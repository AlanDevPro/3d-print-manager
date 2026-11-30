// src/features/admin/types.ts
export type EstadoSolicitud = "pendiente" | "aprobada" | "rechazada";
export type EstadoSuscripcion =
  | "prueba" | "activa" | "vencida" | "suspendida" | "cancelada" | "sin_suscripcion";
export type PeriodoPlan = "prueba" | "semanal" | "mensual";
export type EstadoPago = "pendiente" | "confirmado" | "rechazado";
export type MetodoPago = "qr" | "transferencia" | "efectivo" | "otro";

/* ---------- Filas crudas de Supabase ---------- */
export interface SolicitudRow {
  id: string; user_id: string | null; estado: EstadoSolicitud; canal: string | null;
  mensaje: string | null; nombre_solicitante: string | null; email_solicitante: string | null;
  telefono_solicitante: string | null; nombre_empresa_propuesto: string | null; ciudad: string | null;
  motivo_rechazo: string | null; resuelta_at: string | null; empresa_id: string | null; created_at: string;
}
export interface EmpresaAdminRow {
  empresa_id: string; nombre_comercial: string | null; razon_social: string | null; nit: string | null;
  ciudad: string | null; whatsapp: string | null; logo_url: string | null; created_at: string;
  propietario_id: string | null; propietario_nombre: string | null; propietario_email: string | null;
  propietario_telefono: string | null; suscripcion_id: string | null; plan_id: string | null;
  plan_nombre: string | null; plan_periodo: PeriodoPlan | null; inicio_at: string | null;
  vence_at: string | null; motivo_suspension: string | null; estado_efectivo: EstadoSuscripcion;
  dias_restantes: number | null; miembros: number;
}
export interface MiembroRow {
  id: string; rol: string | null; estado: string | null; user_id: string;
  profiles: { full_name: string | null; email: string | null; telefono: string | null; activo: boolean | null } | null;
}
export interface PropietarioRow {
  id: string; full_name: string | null; email: string | null; telefono: string | null;
  avatar_url: string | null; activo: boolean; motivo_bloqueo: string | null;
  created_at: string; ultimo_acceso_at: string | null; empresas: number;
}
export interface PlanRow {
  id: string; codigo: string; nombre: string; periodo: PeriodoPlan; duracion_dias: number;
  precio: number | string; moneda: string; max_miembros: number | null; activo: boolean; orden: number;
}
export interface PagoRow {
  id: string; empresa_id: string; nombre_comercial: string | null; plan_nombre: string;
  plan_periodo: PeriodoPlan; monto: number | string; moneda: string; metodo: MetodoPago;
  referencia: string | null; comprobante_url: string | null; estado: EstadoPago;
  motivo_rechazo: string | null; periodo_desde: string | null; periodo_hasta: string | null;
  notas: string | null; created_at: string; confirmado_at: string | null;
}
export interface AuditoriaRow {
  id: string; accion: string; entidad: string; entidad_id: string | null;
  detalle: Record<string, unknown> | null; created_at: string;
  actor: { full_name: string | null; email: string | null } | null;
}

/* ---------- Modelos de UI ---------- */
export interface SolicitudAdmin {
  id: string; userId: string | null; estado: EstadoSolicitud; canal: string; mensaje: string;
  nombre: string; email: string; telefono: string; nombreEmpresa: string; ciudad: string;
  motivoRechazo: string; creadaEn: string; resueltaEn: string | null; empresaId: string | null;
}
export interface EmpresaAdmin {
  id: string; nombre: string; razonSocial: string; nit: string; ciudad: string; whatsapp: string;
  logoUrl: string | null; creadaEn: string; propietarioId: string | null; propietarioNombre: string;
  propietarioEmail: string; propietarioTelefono: string; planNombre: string;
  planPeriodo: PeriodoPlan | null; venceEn: string | null; diasRestantes: number | null;
  estado: EstadoSuscripcion; motivoSuspension: string; miembros: number;
}
export interface MiembroEmpresa {
  id: string; userId: string; nombre: string; email: string; telefono: string;
  rol: string; estado: string; cuentaActiva: boolean;
}
export interface PropietarioAdmin {
  id: string; nombre: string; email: string; telefono: string; avatarUrl: string | null;
  activo: boolean; motivoBloqueo: string; creadoEn: string; ultimoAcceso: string | null; empresas: number;
}
export interface Plan {
  id: string; codigo: string; nombre: string; periodo: PeriodoPlan; duracionDias: number;
  precio: number; moneda: string; maxMiembros: number | null; activo: boolean;
}
export interface PagoAdmin {
  id: string; empresaId: string; empresa: string; planNombre: string; periodo: PeriodoPlan;
  monto: number; moneda: string; metodo: MetodoPago; referencia: string; comprobanteUrl: string | null;
  estado: EstadoPago; motivoRechazo: string; desde: string | null; hasta: string | null;
  notas: string; creadoEn: string; confirmadoEn: string | null;
}
export interface AuditoriaItem {
  id: string; accion: string; entidad: string; detalle: Record<string, unknown>;
  actor: string; creadoEn: string;
}
export interface MetricasAdmin {
  empresasTotal: number; enPrueba: number; activas: number; vencidas: number; suspendidas: number;
  porVencer: number; solicitudesPendientes: number; pagosPendientes: number;
  ingresosSemana: number; ingresosMes: number;
}
export interface RegistrarPagoInput {
  empresaId: string; planId: string; monto?: number | null; metodo: MetodoPago;
  referencia?: string; notas?: string;
}
