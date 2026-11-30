// src/features/auth/types/acceso.types.ts

export const ROLES_PLATAFORMA = ["admin", "propietario", "cliente"] as const;
export type RolPlataforma = (typeof ROLES_PLATAFORMA)[number];

export type DestinoAcceso =
  | "PANEL_ADMIN" // Admin general de la plataforma
  | "CREAR_EMPRESA" // Propietario aprobado sin empresa
  | "APP_EMPRESA" // Cualquier rol con membresía activa
  | "SIN_EMPRESA_SOLICITUD"; // Cliente sin membresía (puede solicitar ser propietario)

export type EstadoMembresia = "activo" | "inactivo" | "pendiente";

export interface MembresiaEmpresa {
  id: string;
  empresaId: string;
  rol: string;
  estado: EstadoMembresia;
  empresa: {
    id: string;
    nombre: string;
    logoUrl?: string | null;
  } | null;
}

export interface ProfileUsuario {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  rolPlataforma: RolPlataforma;
}

export interface AccesoUsuario {
  profile: ProfileUsuario;
  membresias: MembresiaEmpresa[];
  membresiaActiva: MembresiaEmpresa | null;
  destino: DestinoAcceso;
}

/** "permitido" = sesión válida y acceso ya resuelto (ver acceso.destino). */
export type EstadoAcceso = "cargando" | "sin_sesion" | "error" | "permitido";

export interface UsuarioSesion {
  id: string;
  email: string | null;
  nombre: string | null;
}

export interface AccesoState {
  estado: EstadoAcceso;
  acceso: AccesoUsuario | null;
  usuario: UsuarioSesion | null;
  error: string | null;
  verificando: boolean;
  refrescar: () => void;
}