// src/features/admin/services/suscripcionesAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapPago, mapPlan } from "../mappers/suscripcionAdminMapper";
import type { EstadoPago, PagoAdmin, PagoRow, Plan, PlanRow, RegistrarPagoInput } from "../types";

export async function listarPlanes(soloActivos = false): Promise<Plan[]> {
  let q = supabase.from("planes").select("*").order("orden", { ascending: true });
  if (soloActivos) q = q.eq("activo", true);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as PlanRow[]).map(mapPlan);
}

export async function actualizarPlan(
  id: string,
  cambios: Partial<Pick<Plan, "precio" | "activo" | "duracionDias" | "nombre">>,
): Promise<void> {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (cambios.precio !== undefined) payload.precio = cambios.precio;
  if (cambios.activo !== undefined) payload.activo = cambios.activo;
  if (cambios.duracionDias !== undefined) payload.duracion_dias = cambios.duracionDias;
  if (cambios.nombre !== undefined) payload.nombre = cambios.nombre;
  const { error } = await supabase.from("planes").update(payload).eq("id", id);
  if (error) throw error;
}

export async function listarPagos(
  estado: EstadoPago | "todos" = "pendiente",
  empresaId?: string,
  limite = 100,
): Promise<PagoAdmin[]> {
  let q = supabase.from("v_admin_pagos").select("*").order("created_at", { ascending: false }).limit(limite);
  if (estado !== "todos") q = q.eq("estado", estado);
  if (empresaId) q = q.eq("empresa_id", empresaId);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as PagoRow[]).map(mapPago);
}

/** Cobro directo (efectivo/QR verificado por el admin): crea el pago y extiende la suscripción. */
export async function registrarPago(input: RegistrarPagoInput): Promise<void> {
  const { error } = await supabase.rpc("registrar_pago_suscripcion", {
    p_empresa_id: input.empresaId,
    p_plan_id: input.planId,
    p_monto: input.monto ?? null,
    p_metodo: input.metodo,
    p_referencia: input.referencia?.trim() || null,
    p_notas: input.notas?.trim() || null,
  });
  if (error) throw error;
}

export async function confirmarPago(pagoId: string): Promise<void> {
  const { error } = await supabase.rpc("confirmar_pago_suscripcion", { p_pago_id: pagoId });
  if (error) throw error;
}

export async function rechazarPago(pagoId: string, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc("rechazar_pago_suscripcion", { p_pago_id: pagoId, p_motivo: motivo?.trim() || null });
  if (error) throw error;
}
