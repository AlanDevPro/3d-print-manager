import type { Profile, RolUsuario } from "@/types/database";
import type { AccountInfo } from "../types";

/** Forma mínima del perfil que expone AuthContext */
export interface PerfilContexto {
  full_name?: string | null;
  email?: string | null;
  telefono?: string | null;
  avatar_url?: string | null;
  rol?: string | null;
}

export function mapDbToAccount(
  perfil: Profile | null,
  authUserId: string,
  authEmail: string | null,
  empresaMiembro?: { empresa_id: string; rol: string } | null,
): AccountInfo {
  return {
    id: authUserId,
    nombre: perfil?.full_name ?? "",
    email: perfil?.email || authEmail || "",
    telefono: perfil?.telefono ?? "",
    avatarUrl: perfil?.avatar_url ?? null,
    rol: (empresaMiembro?.rol as RolUsuario) ?? "cliente",
    empresaId: empresaMiembro?.empresa_id,
  };
}

export function mapPerfilContextoToAccount(
  perfil: PerfilContexto | null | undefined,
  authUser: { id: string; email?: string | null } | null | undefined,
): AccountInfo {
  return {
    id: authUser?.id ?? "",
    nombre: perfil?.full_name ?? "",
    email: perfil?.email || authUser?.email || "",
    telefono: perfil?.telefono ?? "",
    avatarUrl: perfil?.avatar_url || null,
    rol: (perfil?.rol as RolUsuario) ?? "cliente",
  };
}

export function mapAccountToDb(info: Partial<AccountInfo>): Partial<Profile> {
  return {
    ...(info.nombre !== undefined && { full_name: info.nombre }),
    ...(info.telefono !== undefined && { telefono: info.telefono }),
    ...(info.avatarUrl !== undefined && { avatar_url: info.avatarUrl }),
  };
}
