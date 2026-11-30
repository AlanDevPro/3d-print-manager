// src/features/materiales/services/materialesService.ts
import { resolverEmpresaActualUsuario } from "@/features/empresa/services/empresaService";
import { supabase } from "../../../../supabase/client";
import type {
  ConfiguracionEmpresa,
  Filamento,
  FilamentoInput,
  Impresora,
  ImpresoraInput,
  Material,
  ReglaMargenGanancia,
} from "../types";

const DEFAULT_CONFIGURACION = (empresaId: string): ConfiguracionEmpresa => ({
  empresa_id: empresaId,
  costo_kwh: 0.8,
  costo_mano_obra_hora: 15,
  sueldo_mensual: 0,
  horas_laborables_mes: 160,
  tasa_fallo_defecto_pct: 5,
  impuesto_pct: 0,
  margen_ganancia_defecto_pct: 30,
  moneda: "BOB",
  qr_pago_url: null,
  qr_pago_titular: null,
  updated_at: new Date().toISOString(),
  tiempo_dedicacion_minutos: 15,
});

/**
 * Obtiene el ID de la empresa actual asociada al usuario autenticado
 * (`propietario` o `empleado` activo en `empresa_miembros`).
 */
export async function getEmpresaIdByUserId(userId: string): Promise<string> {
  if (!userId) {
    throw new Error("Se requiere un userId válido para consultar la empresa.");
  }

  const activa = await resolverEmpresaActualUsuario(userId);
  console.log("[materialesService] 🔍 Empresa resuelta para userId:", {
    userId,
    empresaId: activa?.empresaId ?? null,
    rol: activa?.rol ?? null,
  });

  if (!activa?.empresaId) {
    throw new Error(
      "No se encontró una empresa activa asociada a este usuario.",
    );
  }

  return activa.empresaId;
}

export async function getMaterialesActivos(
  empresaId: string,
): Promise<Material[]> {
  if (!empresaId) {
    console.warn("[materialesService] ⚠️ getMaterialesActivos sin empresaId.");
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("filamentos")
      .select("*")
      .eq("empresa_id", empresaId)
      .eq("activo", true)
      .order("material", { ascending: true });

    if (error) {
      console.error("[getMaterialesActivos] ❌ Error Supabase:", {
        empresaId,
        message: error.message,
        code: error.code,
      });
      throw new Error(`Error al obtener filamentos: ${error.message}`);
    }

    console.log("[getMaterialesActivos] 📦 Filamentos activos obtenidos:", {
      empresaId,
      total: data?.length ?? 0,
    });

    return data ?? [];
  } catch (err: any) {
    console.error("[getMaterialesActivos] 💥 Excepción:", {
      empresaId,
      error: err?.message ?? err,
    });
    throw err;
  }
}

export async function getTodosLosFilamentos(
  empresaId: string,
): Promise<Filamento[]> {
  if (!empresaId) return [];

  try {
    const { data, error } = await supabase
      .from("filamentos")
      .select("*")
      .eq("empresa_id", empresaId)
      .order("material", { ascending: true });

    if (error) {
      console.error("[getTodosLosFilamentos] Error Supabase:", error.message);
      throw new Error(
        `Error al consultar inventario de filamentos: ${error.message}`,
      );
    }

    return data ?? [];
  } catch (err: any) {
    console.error("[getTodosLosFilamentos] Excepción:", err);
    throw err;
  }
}

export async function crearFilamento(
  empresaId: string,
  input: FilamentoInput,
): Promise<Filamento> {
  if (!empresaId) {
    throw new Error(
      "No se proporcionó un ID de empresa válido para crear el filamento.",
    );
  }

  const { data, error } = await supabase
    .from("filamentos")
    .insert([{ ...input, empresa_id: empresaId }])
    .select()
    .single();

  if (error) {
    console.error("[crearFilamento] Error Supabase:", error.message);
    throw new Error(`Error al registrar el filamento: ${error.message}`);
  }

  return data;
}

export async function getImpresorasActivas(
  empresaId: string,
): Promise<Impresora[]> {
  if (!empresaId) return [];

  try {
    const { data, error } = await supabase
      .from("impresoras")
      .select("*")
      .eq("empresa_id", empresaId)
      .eq("activa", true)
      .order("marca", { ascending: true });

    if (error) {
      console.error("[getImpresorasActivas] Error Supabase:", error.message);
      throw new Error(`Error al obtener impresoras: ${error.message}`);
    }

    return data ?? [];
  } catch (err: any) {
    console.error("[getImpresorasActivas] Excepción:", err);
    throw err;
  }
}

export async function getTodasLasImpresoras(
  empresaId: string,
): Promise<Impresora[]> {
  if (!empresaId) return [];

  try {
    const { data, error } = await supabase
      .from("impresoras")
      .select("*")
      .eq("empresa_id", empresaId)
      .order("marca", { ascending: true });

    if (error) {
      console.error("[getTodasLasImpresoras] Error Supabase:", error.message);
      throw new Error(
        `Error al obtener catálogo de impresoras: ${error.message}`,
      );
    }

    return data ?? [];
  } catch (err: any) {
    console.error("[getTodasLasImpresoras] Excepción:", err);
    throw err;
  }
}

export async function crearImpresora(
  empresaId: string,
  input: ImpresoraInput,
): Promise<Impresora> {
  if (!empresaId) {
    throw new Error(
      "No se proporcionó un ID de empresa válido para crear la impresora.",
    );
  }

  const { data, error } = await supabase
    .from("impresoras")
    .insert([{ ...input, empresa_id: empresaId }])
    .select()
    .single();

  if (error) {
    console.error("[crearImpresora] Error Supabase:", error.message);
    throw new Error(`Error al crear la impresora: ${error.message}`);
  }

  return data;
}

export async function getConfiguracionEmpresa(
  empresaId: string,
): Promise<ConfiguracionEmpresa> {
  if (!empresaId) {
    return DEFAULT_CONFIGURACION("");
  }

  try {
    const { data, error } = await supabase
      .from("configuracion_empresa")
      .select("*")
      .eq("empresa_id", empresaId)
      .maybeSingle();

    if (error) {
      console.error("[getConfiguracionEmpresa] Error Supabase:", error.message);
      throw new Error(`Error al obtener configuración: ${error.message}`);
    }

    if (!data) {
      return DEFAULT_CONFIGURACION(empresaId);
    }

    return data;
  } catch (err: any) {
    console.error("[getConfiguracionEmpresa] Excepción:", err);
    throw err;
  }
}

export async function getReglasMargenGanancia(
  empresaId: string,
): Promise<ReglaMargenGanancia[]> {
  if (!empresaId) return [];

  try {
    const { data, error } = await supabase
      .from("reglas_margen_ganancia")
      .select("*")
      .eq("empresa_id", empresaId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("[getReglasMargenGanancia] Error Supabase:", error.message);
      throw new Error(`Error al obtener reglas de utilidad: ${error.message}`);
    }

    return data ?? [];
  } catch (err: any) {
    console.error("[getReglasMargenGanancia] Excepción:", err);
    throw err;
  }
}
