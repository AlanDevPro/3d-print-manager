// src/features/inventario/services/inventarioService.ts
import { decode } from "base64-arraybuffer";
import * as Crypto from "expo-crypto";
import { File as ExpoFile } from "expo-file-system"; // <--- Alias para evitar colisión de tipos
import { supabase } from "../../../../supabase/client";
import {
  mapCategoriaRow,
  mapFilamentoRow,
  mapFilamentoToInsertRow,
  mapImpresoraRow,
  mapImpresoraToInsertRow,
  mapItemCotizadoRow,
  mapPiezaStockRow,
  mapPiezaToInsertRow,
  type ItemCotizadoRow,
} from "../mappers/inventarioMapper";
import type {
  Categoria,
  Filamento,
  Impresora,
  ItemCotizado,
  NuevaImpresora,
  NuevaPiezaStock,
  NuevoFilamento,
  PiezaStock,
} from "../types";

export type ContextoUsuario = {
  userId: string;
  empresaId: string;
  rol: "admin" | "empleado" | string;
};

const BUCKET_NAME = "empresa-assets";

function generarUUID(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return Crypto.randomUUID();
}

async function subirImagenStorageWeb(
  file: globalThis.File,
  empresaId: string,
  carpeta: "filamentos" | "impresoras",
): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const fileName = `${generarUUID()}.${fileExt}`;
  const filePath = `${empresaId}/${carpeta}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Error al subir la imagen en Web: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}

async function subirImagenStorageNative(
  uri: string,
  empresaId: string,
  carpeta: "filamentos" | "impresoras",
): Promise<string> {
  const cleanUri = uri.split("?")[0];
  const fileExt = cleanUri.split(".").pop()?.toLowerCase() || "jpg";
  const fileName = `${generarUUID()}.${fileExt}`;
  const filePath = `${empresaId}/${carpeta}/${fileName}`;
  const mimeType = fileExt === "png" ? "image/png" : "image/jpeg";

  const file = new ExpoFile(uri);
  const base64Data = await file.base64();
  const arrayBuffer = decode(base64Data);

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, arrayBuffer, {
      contentType: mimeType,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Error al subir la imagen en React Native: ${uploadError.message}`,
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}

async function procesarImagen(
  origenImagen: globalThis.File | string | undefined | null,
  empresaId: string,
  carpeta: "filamentos" | "impresoras",
): Promise<string | null> {
  if (!origenImagen) return null;

  if (typeof origenImagen === "string") {
    if (
      origenImagen.startsWith("file://") ||
      origenImagen.startsWith("ph://") ||
      origenImagen.startsWith("content://")
    ) {
      return await subirImagenStorageNative(origenImagen, empresaId, carpeta);
    }
    return origenImagen;
  }

  if (
    typeof globalThis.File !== "undefined" &&
    origenImagen instanceof globalThis.File
  ) {
    return await subirImagenStorageWeb(origenImagen, empresaId, carpeta);
  }

  return null;
}

export async function obtenerContextoUsuario(): Promise<ContextoUsuario> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("No hay sesión activa");

  const userId = authData.user.id;

  const { data: miembro, error: miembroError } = await supabase
    .from("empresa_miembros")
    .select("empresa_id, rol")
    .eq("user_id", userId)
    .eq("estado", "activo")
    .single();

  if (miembroError || !miembro) {
    throw new Error("El usuario no pertenece a ninguna empresa activa");
  }

  return {
    userId,
    empresaId: miembro.empresa_id,
    rol: miembro.rol,
  };
}

/* ───────────────────────── Filamentos ───────────────────────── */

export async function obtenerFilamentos(
  empresaId: string,
): Promise<Filamento[]> {
  const { data, error } = await supabase
    .from("filamentos")
    .select("*")
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapFilamentoRow);
}

export async function crearFilamento(
  nuevo: NuevoFilamento,
  empresaId: string,
): Promise<Filamento> {
  const origenImagen = nuevo.imagenUrl || nuevo.imagenFile;
  const imagenUrlFinal = await procesarImagen(
    origenImagen as any,
    empresaId,
    "filamentos",
  );

  const { data, error } = await supabase
    .from("filamentos")
    .insert(mapFilamentoToInsertRow(nuevo, empresaId, imagenUrlFinal))
    .select()
    .single();

  if (error) throw error;
  return mapFilamentoRow(data);
}

/* ───────────────────────── Impresoras ───────────────────────── */

export async function obtenerImpresoras(
  empresaId: string,
): Promise<Impresora[]> {
  const { data, error } = await supabase
    .from("impresoras")
    .select("*")
    .eq("empresa_id", empresaId)
    .eq("activa", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapImpresoraRow);
}

export async function crearImpresora(
  nueva: NuevaImpresora,
  empresaId: string,
): Promise<Impresora> {
  const origenImagen = nueva.imagenUrl || nueva.imagenFile;
  const imagenUrlFinal = await procesarImagen(
    origenImagen as any,
    empresaId,
    "impresoras",
  );

  const { data, error } = await supabase
    .from("impresoras")
    .insert(mapImpresoraToInsertRow(nueva, empresaId, imagenUrlFinal))
    .select()
    .single();

  if (error) throw error;
  return mapImpresoraRow(data);
}

/* ───────────────────────── Categorías ───────────────────────── */

const COLORES_CATEGORIA = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
];

export async function obtenerCategorias(
  empresaId: string,
): Promise<Categoria[]> {
  const { data, error } = await supabase
    .from("categorias_producto")
    .select("*")
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .order("orden", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapCategoriaRow);
}

export async function crearCategoria(
  nombre: string,
  empresaId: string,
  orden: number,
): Promise<Categoria> {
  const { data, error } = await supabase
    .from("categorias_producto")
    .insert({
      empresa_id: empresaId,
      nombre: nombre.trim(),
      color_hex: COLORES_CATEGORIA[orden % COLORES_CATEGORIA.length],
      orden,
      activo: true,
    })
    .select()
    .single();

  if (error) throw error;
  return mapCategoriaRow(data);
}

/* ───────────────────────── Piezas en stock ───────────────────────── */

const PIEZA_SELECT =
  "*, categorias_producto(nombre, color_hex), filamentos(material, color, color_hex, marca), impresoras(modelo, marca)";

export async function obtenerPiezasStock(
  empresaId: string,
): Promise<PiezaStock[]> {
  const { data, error } = await supabase
    .from("piezas_stock")
    .select(PIEZA_SELECT)
    .eq("empresa_id", empresaId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapPiezaStockRow);
}

export async function crearPiezaStock(
  nueva: NuevaPiezaStock,
  contexto: ContextoUsuario,
): Promise<PiezaStock> {
  const { data, error } = await supabase
    .from("piezas_stock")
    .insert(mapPiezaToInsertRow(nueva, contexto.empresaId, contexto.userId))
    .select(PIEZA_SELECT)
    .single();

  if (error) throw error;
  return mapPiezaStockRow(data);
}

/** Busca piezas ya cotizadas (cotizacion_items) de la empresa. Sin término devuelve las más recientes. */
export async function buscarItemsCotizados(
  empresaId: string,
  termino: string,
  limite = 15,
): Promise<ItemCotizado[]> {
  let query = supabase
    .from("cotizacion_items")
    .select(
      "id, cotizacion_id, nombre_pieza, cantidad, peso_gramos, tiempo_impresion_horas, costo_subtotal_item, imagen_url, created_at, impresora_id, filamento_id, impresoras(modelo, marca), filamentos(material, color, marca), cotizaciones!inner(empresa_id, cliente_nombre, codigo_cotizacion)",
    )
    .eq("cotizaciones.empresa_id", empresaId)
    .order("created_at", { ascending: false })
    .limit(limite);

  const limpio = termino.trim().replace(/[%,()]/g, " ");
  if (limpio) {
    query = query.ilike("nombre_pieza", `%${limpio}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as ItemCotizadoRow[]).map(mapItemCotizadoRow);
}