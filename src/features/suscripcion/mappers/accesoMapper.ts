// src/features/suscripcion/mappers/accesoMapper.ts
import type { AccesoEmpresa, AccesoRow } from "../types";

export function mapAcceso(r: AccesoRow): AccesoEmpresa {
  return {
    tieneAcceso: r.tiene_acceso,
    estado: r.estado,
    empresaId: r.empresa_id ?? null,
    plan: r.plan ?? null,
    venceEn: r.vence_at ?? null,
    diasRestantes: r.dias_restantes ?? null,
    esPrueba: r.es_prueba ?? false,
    motivo: r.motivo ?? "",
  };
}
