export type CanalSolicitud = "whatsapp" | "correo" | "app";
export type EstadoSolicitud = "pendiente" | "aprobada" | "rechazada" | "cancelada";

export interface SolicitudPropietario {
  id: string;
  userId: string;
  estado: EstadoSolicitud;
  canal: CanalSolicitud;
  mensaje: string | null;
  nombreSolicitante: string | null;
  emailSolicitante: string | null;
  telefonoSolicitante: string | null;
  nombreEmpresaPropuesto: string | null;
  ciudad: string | null;
  motivoRechazo: string | null;
  resueltaPor: string | null;
  resueltaAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NuevaSolicitudInput {
  canal: CanalSolicitud;
  mensaje?: string;
  nombreEmpresa?: string;
  telefono?: string;
  ciudad?: string;
}

export interface SolicitudCreada extends SolicitudPropietario {
  yaExistia: boolean;
}