// src/features/admin/mappers/solicitudAdminMapper.ts
import type { SolicitudAdmin, SolicitudRow } from "../types";

export function mapSolicitudAdmin(r: SolicitudRow): SolicitudAdmin {
  return {
    id: r.id,
    userId: r.user_id,
    estado: r.estado,
    canal: r.canal ?? "",
    mensaje: r.mensaje ?? "",
    nombre: r.nombre_solicitante ?? "Sin nombre",
    email: r.email_solicitante ?? "",
    telefono: r.telefono_solicitante ?? "",
    nombreEmpresa: r.nombre_empresa_propuesto ?? "",
    ciudad: r.ciudad ?? "",
    motivoRechazo: r.motivo_rechazo ?? "",
    creadaEn: r.created_at,
    resueltaEn: r.resuelta_at,
    empresaId: r.empresa_id,
  };
}
