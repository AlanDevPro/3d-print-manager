// src/features/admin/mappers/empresaAdminMapper.ts
import type {
  EmpresaAdmin, EmpresaAdminRow, MiembroEmpresa, MiembroRow, PropietarioAdmin, PropietarioRow,
} from "../types";

export function mapEmpresaAdmin(r: EmpresaAdminRow): EmpresaAdmin {
  if (!r) return {} as EmpresaAdmin;
  return {
    id: r.empresa_id ?? "",
    nombre: r.nombre_comercial ?? r.razon_social ?? "Empresa sin nombre",
    razonSocial: r.razon_social ?? "",
    nit: r.nit ?? "",
    ciudad: r.ciudad ?? "",
    whatsapp: r.whatsapp ?? "",
    logoUrl: r.logo_url ?? null,
    creadaEn: r.created_at ?? new Date().toISOString(),
    propietarioId: r.propietario_id ?? "",
    propietarioNombre: r.propietario_nombre ?? "Sin propietario",
    propietarioEmail: r.propietario_email ?? "",
    propietarioTelefono: r.propietario_telefono ?? r.whatsapp ?? "",
    planNombre: r.plan_nombre ?? "Sin plan",
    planPeriodo: r.plan_periodo ?? "prueba",
    venceEn: r.vence_at ?? new Date().toISOString(),
    diasRestantes: r.dias_restantes ?? 0,
    estado: r.estado_efectivo ?? "sin_suscripcion", // 👈 Corregido aquí
    motivoSuspension: r.motivo_suspension ?? "",
    miembros: r.miembros ?? 0,
  };
}

export function mapMiembro(r: MiembroRow): MiembroEmpresa {
  if (!r) return {} as MiembroEmpresa;
  return {
    id: r.id ?? "",
    userId: r.user_id ?? "",
    nombre: r.profiles?.full_name ?? "Sin nombre",
    email: r.profiles?.email ?? "",
    telefono: r.profiles?.telefono ?? "",
    rol: r.rol ?? "empleado",
    estado: r.estado ?? "activo",
    cuentaActiva: r.profiles?.activo ?? true,
  };
}

export function mapPropietario(r: PropietarioRow): PropietarioAdmin {
  if (!r) return {} as PropietarioAdmin;
  return {
    id: r.id ?? "",
    nombre: r.full_name ?? "Sin nombre",
    email: r.email ?? "",
    telefono: r.telefono ?? "",
    avatarUrl: r.avatar_url ?? null,
    activo: r.activo ?? true,
    motivoBloqueo: r.motivo_bloqueo ?? "",
    creadoEn: r.created_at ?? new Date().toISOString(),
    ultimoAcceso: r.ultimo_acceso_at ?? null,
    empresas: r.empresas ?? 0,
  };
}