// src/features/empresa/services/empresaService.ts
import type { Empresa } from "@/types/database";
import { supabase } from "../../../../supabase/client";
import { mapEmpresaToDb } from "../mappers/empresaMapper";
import type { EmpresaInfo } from "../types";
import { esUriLocal, subirLogoEmpresa } from "./logoService";

const ROLES_STAFF_ACTIVOS = ["propietario", "empleado"] as const;

export interface EmpresaActivaUsuario {
  empresa: Empresa;
  empresaId: string;
  rol: string | null;
}

/**
 * Resuelve la empresa actual del usuario autenticado priorizando su membresía
 * activa en `empresa_miembros` (`propietario` o `empleado`), con respaldo a la
 * empresa creada por el usuario (`creado_por`) o a `empresaIdSolicitado` si coincide.
 */
export async function resolverEmpresaActualUsuario(
  userId?: string | null,
  empresaIdSolicitado?: string | null,
): Promise<EmpresaActivaUsuario | null> {
  let resolvedUserId = userId?.trim() || null;

  if (!resolvedUserId) {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(
        `Error al obtener la sesión del usuario: ${sessionError.message}`,
      );
    }
    resolvedUserId = session?.user?.id ?? null;
  }

  if (!resolvedUserId) {
    return null;
  }

  // 1. Buscar membresías activas de staff (propietario o empleado) del usuario
  const { data: membresias, error: errorMiembros } = await supabase
    .from("empresa_miembros")
    .select("empresa_id, rol, estado, created_at")
    .eq("user_id", resolvedUserId)
    .eq("estado", "activo")
    .in("rol", [...ROLES_STAFF_ACTIVOS])
    .order("created_at", { ascending: true });

  if (errorMiembros) {
    throw new Error(
      `Error al consultar membresías de empresa: ${errorMiembros.message}`,
    );
  }

  let empresaIdObjetivo: string | null = null;
  let rolEncontrado: string | null = null;

  if (membresias && membresias.length > 0) {
    const solicitadaLimpia = empresaIdSolicitado?.trim();
    const matchSolicitada = solicitadaLimpia
      ? membresias.find((m) => m.empresa_id === solicitadaLimpia)
      : undefined;

    const elegida = matchSolicitada ?? membresias[0];
    empresaIdObjetivo = elegida.empresa_id;
    rolEncontrado = elegida.rol;
  } else {
    // 2. Respaldo: empresa creada directamente por el usuario
    const { data: empresaCreada, error: errorCreada } = await supabase
      .from("empresas")
      .select("id")
      .eq("creado_por", resolvedUserId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (errorCreada) {
      throw new Error(
        `Error al consultar empresa creada por el usuario: ${errorCreada.message}`,
      );
    }

    if (empresaCreada?.id) {
      empresaIdObjetivo = empresaCreada.id;
      rolEncontrado = "propietario";
    }
  }

  if (!empresaIdObjetivo) {
    return null;
  }

  const { data: empresaData, error: errorEmpresa } = await supabase
    .from("empresas")
    .select("*")
    .eq("id", empresaIdObjetivo)
    .maybeSingle();

  if (errorEmpresa) {
    throw new Error(
      `Error al obtener los datos de la empresa: ${errorEmpresa.message}`,
    );
  }

  if (!empresaData) {
    return null;
  }

  return {
    empresa: empresaData as Empresa,
    empresaId: empresaData.id,
    rol: rolEncontrado,
  };
}

export async function obtenerEmpresa(
  empresaId?: string,
  userId?: string | null,
): Promise<Empresa | null> {
  if (empresaId?.trim()) {
    const { data, error } = await supabase
      .from("empresas")
      .select("*")
      .eq("id", empresaId.trim())
      .maybeSingle();

    if (error) {
      throw new Error(
        `Error al obtener los datos de la empresa: ${error.message}`,
      );
    }
    return data;
  }

  const activa = await resolverEmpresaActualUsuario(userId);
  return activa?.empresa ?? null;
}

/**
 * Sube el logo si es local y crea o actualiza el registro de la empresa
 * en un entorno multiempresa (sin forzar `esSingleton`).
 */
export async function guardarEmpresaService(
  info: EmpresaInfo,
  empresaId?: string | null,
): Promise<Empresa> {
  const idObjetivo = info.id?.trim() || empresaId?.trim() || null;

  const logoUrl =
    info.logoUrl && esUriLocal(info.logoUrl)
      ? await subirLogoEmpresa(info.logoUrl, idObjetivo ?? "nueva")
      : info.logoUrl;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const payload = mapEmpresaToDb(session?.user?.id ?? null, {
    ...info,
    ...(idObjetivo ? { id: idObjetivo } : {}),
    logoUrl,
    esSingleton: false,
  });

  if (idObjetivo) {
    const { data, error } = await supabase
      .from("empresas")
      .update(payload)
      .eq("id", idObjetivo)
      .select()
      .single();

    if (error) {
      throw new Error(
        `Error en base de datos al actualizar empresa: ${error.message}`,
      );
    }
    return data;
  }

  const { data, error } = await supabase
    .from("empresas")
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(
      `Error en base de datos al crear empresa: ${error.message}`,
    );
  }
  return data;
}
