// src/features/admin/services/auditoriaAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapAuditoria } from "../mappers/suscripcionAdminMapper";
import type { AuditoriaItem, AuditoriaRow } from "../types";

export async function listarAuditoria(limite = 100): Promise<AuditoriaItem[]> {
  const { data, error } = await supabase
    .from("admin_audit_log")
    .select("id, accion, entidad, entidad_id, detalle, created_at, actor:actor_id(full_name, email)")
    .order("created_at", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return ((data ?? []) as unknown as AuditoriaRow[]).map(mapAuditoria);
}
