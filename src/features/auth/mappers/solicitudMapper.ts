import type { SolicitudPropietario } from "../types/solicitud.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapSolicitud = (r: any): SolicitudPropietario => ({
  id: r.id,
  userId: r.user_id,
  estado: r.estado,
  canal: r.canal,
  mensaje: r.mensaje ?? null,
  nombreSolicitante: r.nombre_solicitante ?? null,
  emailSolicitante: r.email_solicitante ?? null,
  telefonoSolicitante: r.telefono_solicitante ?? null,
  nombreEmpresaPropuesto: r.nombre_empresa_propuesto ?? null,
  ciudad: r.ciudad ?? null,
  motivoRechazo: r.motivo_rechazo ?? null,
  resueltaPor: r.resuelta_por ?? null,
  resueltaAt: r.resuelta_at ?? null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});