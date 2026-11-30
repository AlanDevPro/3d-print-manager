// src/features/admin/services/solicitudesAdminService.ts
// Reemplaza a src/feature/admin/services/solicitudesAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapSolicitudAdmin } from "../mappers/solicitudAdminMapper";
import type { EstadoSolicitud, SolicitudAdmin, SolicitudRow } from "../types";

export async function listarSolicitudes(
  estado: EstadoSolicitud | "todas" = "pendiente",
): Promise<SolicitudAdmin[]> {
  let q = supabase.from("solicitudes_propietario").select("*").order("created_at", { ascending: false });
  if (estado !== "todas") q = q.eq("estado", estado);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as SolicitudRow[]).map(mapSolicitudAdmin);
}

/** Aprueba (crea propietario/empresa vía RPC existente) y la empresa nace con 7 días de prueba (trigger). */
export async function aprobarSolicitudPropietario(solicitudId: string): Promise<void> {
  const { error } = await supabase.rpc("aprobar_solicitud_admin", { p_solicitud_id: solicitudId });
  if (error) throw error;
}

export async function rechazarSolicitudPropietario(solicitudId: string, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc("rechazar_solicitud_admin", {
    p_solicitud_id: solicitudId,
    p_motivo: motivo?.trim() || null,
  });
  if (error) throw error;
}
