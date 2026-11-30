// src/features/suscripcion/services/accesoSuscripcionService.ts
import { supabase } from "../../../../supabase/client";
import { mapAcceso } from "../mappers/accesoMapper";
import type { AccesoEmpresa, AccesoRow } from "../types";

/** Estado de acceso del usuario actual (propietario, empleado, cliente o admin). */
export async function obtenerMiAcceso(): Promise<AccesoEmpresa> {
  const { data, error } = await supabase.rpc("mi_estado_acceso");
  if (error) throw error;
  return mapAcceso(data as AccesoRow);
}

/** El propietario avisa que pagó (queda "Por verificar" en Cobros del admin). */
export async function reportarPagoSuscripcion(params: {
  planId: string; monto: number; referencia?: string; comprobanteUrl?: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc("reportar_pago_suscripcion", {
    p_plan_id: params.planId,
    p_monto: params.monto,
    p_referencia: params.referencia ?? null,
    p_comprobante_url: params.comprobanteUrl ?? null,
  });
  if (error) throw error;
  return data as string;
}
