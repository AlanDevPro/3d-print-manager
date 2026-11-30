// src/features/admin/mappers/suscripcionAdminMapper.ts
import type {
  AuditoriaItem, AuditoriaRow, MetricasAdmin, PagoAdmin, PagoRow, Plan, PlanRow,
} from "../types";

export function mapPlan(r: PlanRow): Plan {
  return {
    id: r.id, codigo: r.codigo, nombre: r.nombre, periodo: r.periodo,
    duracionDias: r.duracion_dias, precio: Number(r.precio), moneda: r.moneda,
    maxMiembros: r.max_miembros, activo: r.activo,
  };
}

export function mapPago(r: PagoRow): PagoAdmin {
  return {
    id: r.id, empresaId: r.empresa_id, empresa: r.nombre_comercial ?? "Empresa",
    planNombre: r.plan_nombre, periodo: r.plan_periodo, monto: Number(r.monto), moneda: r.moneda,
    metodo: r.metodo, referencia: r.referencia ?? "", comprobanteUrl: r.comprobante_url,
    estado: r.estado, motivoRechazo: r.motivo_rechazo ?? "", desde: r.periodo_desde,
    hasta: r.periodo_hasta, notas: r.notas ?? "", creadoEn: r.created_at, confirmadoEn: r.confirmado_at,
  };
}

export function mapAuditoria(r: AuditoriaRow): AuditoriaItem {
  return {
    id: r.id, accion: r.accion, entidad: r.entidad, detalle: r.detalle ?? {},
    actor: r.actor?.full_name ?? r.actor?.email ?? "Sistema", creadoEn: r.created_at,
  };
}

export function mapMetricas(j: Record<string, number | string>): MetricasAdmin {
  const n = (k: string) => Number(j[k] ?? 0);
  return {
    empresasTotal: n("empresas_total"), enPrueba: n("en_prueba"), activas: n("activas"),
    vencidas: n("vencidas"), suspendidas: n("suspendidas"), porVencer: n("por_vencer"),
    solicitudesPendientes: n("solicitudes_pendientes"), pagosPendientes: n("pagos_pendientes"),
    ingresosSemana: n("ingresos_semana"), ingresosMes: n("ingresos_mes"),
  };
}
