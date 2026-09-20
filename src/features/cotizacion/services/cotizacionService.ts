import { decode } from "base64-arraybuffer";
import * as Crypto from "expo-crypto";
import { File } from "expo-file-system";
import { supabase } from "../../../../supabase/client";
import type { ResultadoCotizacion } from "../types";

interface PiezaFotoInput {
  id: string;
  fotoUri: string | null;
}

interface GuardarCotizacionParams {
  userId: string;
  empresaId?: string;
  clienteId: string | null;
  clienteNombre: string;
  clienteContacto: string | null;
  notas: string | null;
  impresoraId: string;
  filamentoId: string;
  tiempoPreparacionMinutos: number;
  tiempoPostprocesadoMinutos: number;
  costoDisenoTotal?: number;
  resultado: ResultadoCotizacion;
  piezasFotos: PiezaFotoInput[];
}

/**
 * Sube la foto de UNA pieza al bucket "empresa-assets", bajo
 * cotizacion-items/{userId}/{timestamp}_{uuid}.{ext}
 */
async function subirFotoPieza(
  userId: string,
  imagenUri: string,
): Promise<string | null> {
  try {
    const cleanUri = imagenUri.split("?")[0];
    const fileExtension = cleanUri.split(".").pop()?.toLowerCase() || "jpg";
    const mimeType = fileExtension === "png" ? "image/png" : "image/jpeg";

    const fileName = `${userId}/${Date.now()}_${Crypto.randomUUID()}.${fileExtension}`;
    const filePath = `cotizacion-items/${fileName}`;

    const file = new File(imagenUri);
    const base64Data = await file.base64();
    const arrayBuffer = decode(base64Data);

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("empresa-assets")
      .upload(filePath, arrayBuffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadError) {
      console.error("❌ Error subiendo foto de pieza a Storage:", uploadError);
      throw new Error(`Error en Storage: ${uploadError.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from("empresa-assets")
      .getPublicUrl(uploadData.path);

    return publicUrlData.publicUrl;
  } catch (error) {
    console.error("❌ Error detallado en subirFotoPieza:", error);
    return null;
  }
}

/**
 * 🔩 Busca en el catálogo de accesorios de la empresa uno con el mismo
 * nombre (sin importar mayúsculas/espacios); si no existe, lo crea con el
 * costo unitario indicado. Devuelve el id del accesorio a usar en
 * `cotizacion_item_accesorios`.
 */
async function obtenerOCrearAccesorio(
  empresaId: string,
  nombre: string,
  descripcion: string | null,
  costoUnitario: number,
): Promise<string> {
  const nombreLimpio = nombre.trim();

  const { data: existente, error: errorBusqueda } = await supabase
    .from("accesorios")
    .select("id")
    .eq("empresa_id", empresaId)
    .ilike("nombre", nombreLimpio)
    .maybeSingle();

  if (errorBusqueda) throw errorBusqueda;
  if (existente) return existente.id;

  const { data: nuevoAccesorio, error: errorInsert } = await supabase
    .from("accesorios")
    .insert({
      empresa_id: empresaId,
      nombre: nombreLimpio,
      descripcion: descripcion || null,
      costo_unitario: costoUnitario,
    })
    .select("id")
    .single();

  if (errorInsert) throw errorInsert;
  return nuevoAccesorio.id;
}

export async function guardarCotizacion({
  userId,
  empresaId,
  clienteId,
  clienteNombre,
  clienteContacto,
  notas,
  impresoraId,
  filamentoId,
  tiempoPreparacionMinutos,
  tiempoPostprocesadoMinutos,
  costoDisenoTotal = 0,
  resultado,
  piezasFotos,
}: GuardarCotizacionParams) {
  const tokenPublico = Crypto.randomUUID();

  // 1. Cabecera de la cotización
  const { data: cotizacion, error: errorCotizacion } = await supabase
    .from("cotizaciones")
    .insert({
      creado_por: userId,
      empresa_id: empresaId ?? null,
      cliente_id: clienteId,
      cliente_nombre: clienteNombre,
      cliente_contacto: clienteContacto,
      costo_directo_total: resultado.costo_directo_total,
      costo_indirecto_total: resultado.costo_indirecto_total,
      costo_fallos_total: resultado.costo_fallos_total,
      costo_diseno_total: costoDisenoTotal,
      subtotal_costo_base: resultado.subtotal_costo_base,
      monto_ganancia: resultado.monto_ganancia,
      monto_impuesto: resultado.monto_impuesto,
      precio_final: resultado.precio_final,
      margen_ganancia_aplicado_pct: resultado.margen_ganancia_aplicado_pct,
      estado: "pendiente",
      notas,
      token_publico: tokenPublico,
    })
    .select()
    .single();

  if (errorCotizacion) throw errorCotizacion;

  // 2. Subir la foto de CADA pieza en paralelo, mapeada por id
  const fotoPorPieza = new Map<string, string | null>();
  await Promise.all(
    piezasFotos.map(async ({ id, fotoUri }) => {
      if (!fotoUri) {
        fotoPorPieza.set(id, null);
        return;
      }
      const url = await subirFotoPieza(userId, fotoUri);
      fotoPorPieza.set(id, url);
    }),
  );

  // 3. Insertar renglones — convirtiendo correctamente horas y minutos a formato decimal
  const itemsAInsertar = resultado.piezas.map((pieza) => {
    // 💡 Conversión profesional: Sumamos horas enteras + minutos convertidos a fracción de hora
    const horasDecimales =
      (Number(pieza.tiempo_impresion_horas) || 0) +
      (Number(pieza.tiempo_impresion_minutos) || 0) / 60;

    return {
      cotizacion_id: cotizacion.id,
      impresora_id: impresoraId,
      filamento_id: filamentoId,
      nombre_pieza: pieza.nombre_pieza,
      cantidad: pieza.cantidad,
      peso_gramos: pieza.peso_gramos,

      // ✅ Enviamos el total combinado en formato decimal (ej: 0.25 para 15 min)
      tiempo_impresion_horas: horasDecimales,

      tiempo_preparacion_minutos: tiempoPreparacionMinutos,
      tiempo_postprocesado_minutos: tiempoPostprocesadoMinutos,
      costo_material: pieza.costo_material_unit,
      costo_energia: pieza.costo_energia_unit,
      costo_amortizacion: pieza.costo_amortizacion_unit,
      costo_mantenimiento: 0,
      costo_mano_obra: pieza.costo_mano_obra_unit,
      costo_subtotal_item: pieza.subtotal_directo_pieza,
      imagen_url: fotoPorPieza.get(pieza.id) ?? null,
    };
  });

  // .select("id") es necesario para poder vincular después cada renglón
  // insertado con su(s) accesorio(s) en cotizacion_item_accesorios.
  const { data: itemsInsertados, error: errorItems } = await supabase
    .from("cotizacion_items")
    .insert(itemsAInsertar)
    .select("id");

  if (errorItems) throw errorItems;

  // 4. 🔩 Accesorios: por cada pieza que tenga uno, se busca/crea en el
  // catálogo `accesorios` de la empresa y se vincula al item recién creado
  // en `cotizacion_item_accesorios`, guardando el costo aplicado en ese
  // momento (por si el precio del catálogo cambia después).
  if (empresaId) {
    const accesoriosAInsertar: Array<{
      cotizacion_item_id: string;
      accesorio_id: string;
      cantidad: number;
      costo_unitario_aplicado: number;
    }> = [];

    for (let i = 0; i < resultado.piezas.length; i++) {
      const piezaResultado = resultado.piezas[i];
      const itemInsertado = itemsInsertados?.[i];

      if (
        !itemInsertado ||
        !piezaResultado.tiene_accesorio ||
        !piezaResultado.accesorio_nombre ||
        piezaResultado.costo_accesorio_total <= 0
      ) {
        continue;
      }

      const accesorioId = await obtenerOCrearAccesorio(
        empresaId,
        piezaResultado.accesorio_nombre,
        piezaResultado.accesorio_descripcion ?? null,
        piezaResultado.costo_accesorio_unit,
      );

      accesoriosAInsertar.push({
        cotizacion_item_id: itemInsertado.id,
        accesorio_id: accesorioId,
        cantidad: piezaResultado.cantidad,
        costo_unitario_aplicado: piezaResultado.costo_accesorio_unit,
      });
    }

    if (accesoriosAInsertar.length > 0) {
      const { error: errorAccesorios } = await supabase
        .from("cotizacion_item_accesorios")
        .insert(accesoriosAInsertar);

      if (errorAccesorios) throw errorAccesorios;
    }
  } else if (resultado.piezas.some((p) => p.tiene_accesorio)) {
    console.warn(
      "⚠️ No se guardaron los accesorios de las piezas: falta empresaId en guardarCotizacion.",
    );
  }

  return cotizacion;
}
