// src/features/admin/services/empresasAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapEmpresaAdmin, mapMiembro } from "../mappers/empresaAdminMapper";
import type { EmpresaAdmin, EmpresaAdminRow, EstadoSuscripcion, MiembroEmpresa, MiembroRow } from "../types";

export async function listarEmpresas(estado: EstadoSuscripcion | "todas" = "todas"): Promise<EmpresaAdmin[]> {
  let q = supabase.from("v_admin_empresas").select("*").order("created_at", { ascending: false });
  if (estado !== "todas") q = q.eq("estado_efectivo", estado);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as EmpresaAdminRow[]).map(mapEmpresaAdmin);
}

export async function obtenerEmpresa(empresaId: string): Promise<EmpresaAdmin> {
  const { data, error } = await supabase.from("v_admin_empresas").select("*").eq("empresa_id", empresaId).single();
  if (error) throw error;
  return mapEmpresaAdmin(data as EmpresaAdminRow);
}

export async function listarMiembrosEmpresa(empresaId: string): Promise<MiembroEmpresa[]> {
  const { data, error } = await supabase
    .from("empresa_miembros")
    .select("id, rol, estado, user_id, profiles:user_id(full_name, email, telefono, activo)")
    .eq("empresa_id", empresaId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as MiembroRow[]).map(mapMiembro);
}

export async function suspenderEmpresa(empresaId: string, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc("suspender_empresa", { p_empresa_id: empresaId, p_motivo: motivo?.trim() || null });
  if (error) throw error;
}

export async function reactivarEmpresa(empresaId: string): Promise<void> {
  const { error } = await supabase.rpc("reactivar_empresa", { p_empresa_id: empresaId });
  if (error) throw error;
}

export async function extenderSuscripcion(empresaId: string, dias: number, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc("extender_suscripcion", {
    p_empresa_id: empresaId, p_dias: dias, p_motivo: motivo?.trim() || null,
  });
  if (error) throw error;
}
