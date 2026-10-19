// src/features/empresa/services/empresaService.ts
import type { Empresa } from "@/types/database";
import { supabase } from "../../../../supabase/client";
import { mapEmpresaToDb } from "../mappers/empresaMapper";
import type { EmpresaInfo } from "../types";
import { esUriLocal, subirLogoEmpresa } from "./logoService";

export async function obtenerEmpresa(
  empresaId?: string,
): Promise<Empresa | null> {
  let query = supabase.from("empresas").select("*");
  query = empresaId
    ? query.eq("id", empresaId)
    : query.eq("es_singleton", true);

  const { data, error } = await query.maybeSingle();
  if (error) {
    throw new Error(
      `Error al obtener los datos de la empresa: ${error.message}`,
    );
  }
  return data;
}

/** Sube el logo si es local y hace upsert del registro de la empresa respetando la regla singleton. */
export async function guardarEmpresaService(
  info: EmpresaInfo,
): Promise<Empresa> {
  const logoUrl =
    info.logoUrl && esUriLocal(info.logoUrl)
      ? await subirLogoEmpresa(info.logoUrl, info.id ?? "singleton")
      : info.logoUrl;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const payload = mapEmpresaToDb(session?.user?.id ?? null, {
    ...info,
    logoUrl,
    es_singleton: true, // Forzamos que se mantenga como singleton
  });

  // CORRECCIÓN CLAVE: Añadir { onConflict: 'es_singleton' }
  // Esto le indica a PostgreSQL que si ya existe un registro con es_singleton,
  // en lugar de lanzar error por duplicado, haga un UPDATE de los campos enviados.
  const { data, error } = await supabase
    .from("empresas")
    .upsert(payload, { onConflict: "es_singleton" })
    .select()
    .single();

  if (error) {
    throw new Error(
      `Error en base de datos al guardar empresa: ${error.message}`,
    );
  }
  return data;
}
