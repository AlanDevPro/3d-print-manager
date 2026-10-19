import type { RolUsuario } from "@/types/database";

// Re-exportamos el tipo para que otros módulos lo importen desde aquí
export type { RolUsuario };

export interface AccountInfo {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  avatarUrl: string | null;
  rol: RolUsuario;
  empresaId?: string;
}

export const ACCOUNT_VACIA: AccountInfo = {
  id: "",
  nombre: "",
  email: "",
  telefono: "",
  avatarUrl: null,
  rol: "cliente",
};

/** Borrador editable de la sección "Datos Personales" */
export interface PerfilDraft {
  nombre: string;
  telefono: string;
}

export interface ErroresPerfil {
  nombre?: string;
  telefono?: string;
}
