// src/features/admin/services/propietariosAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapPropietario } from "../mappers/empresaAdminMapper";
import type { PropietarioAdmin, PropietarioRow } from "../types";

export async function listarPropietarios(): Promise<PropietarioAdmin[]> {
  const { data, error } = await supabase.from("v_admin_propietarios").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as PropietarioRow[]).map(mapPropietario);
}

/** Bloquea o reactiva una cuenta (propietario o empleado) en toda la plataforma. */
export async function setUsuarioActivo(userId: string, activo: boolean, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc("admin_set_usuario_activo", {
    p_user_id: userId, p_activo: activo, p_motivo: motivo?.trim() || null,
  });
  if (error) throw error;
}
