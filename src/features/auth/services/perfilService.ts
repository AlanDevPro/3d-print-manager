import { supabase } from "../../../../supabase/client";

// Compatibilidad: otros módulos pueden seguir importando uploadAvatar desde aquí
export { subirAvatar as uploadAvatar } from "./avatarService";

export type RolUsuario = "admin" | "empleado" | "cliente" | "propietario";

export interface UserProfile {
  id: string;
  full_name?: string;
  email?: string;
  avatarUrl?: string;
  telefono?: string;
  rol?: RolUsuario;
  empresaId?: string;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  telefono: string | null;
}

const PROFILE_SELECT_COLUMNS = "id, full_name, email, avatar_url, telefono";

function mapDbRowToProfile(
  row: ProfileRow,
  rol: RolUsuario = "cliente",
  empresaId?: string,
): UserProfile {
  return {
    id: row.id,
    full_name: row.full_name ?? "",
    email: row.email ?? "",
    avatarUrl: row.avatar_url ?? "",
    telefono: row.telefono ?? "",
    rol,
    empresaId,
  };
}

/** Obtiene el perfil del usuario activo incluyendo su rol en la empresa. */
export const getProfile = async (
  userId: string,
): Promise<UserProfile | null> => {
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("Error al obtener perfil:", profileError);
    throw new Error(`profiles: ${profileError.message}`);
  }

  if (!profileData) return null;

  const { data: miembroData } = await supabase
    .from("empresa_miembros")
    .select("empresa_id, rol")
    .eq("user_id", userId)
    .eq("estado", "activo")
    .maybeSingle();

  return mapDbRowToProfile(
    profileData as unknown as ProfileRow,
    (miembroData?.rol as RolUsuario) ?? "cliente",
    miembroData?.empresa_id ?? undefined,
  );
};

/**
 * Actualiza el perfil en `profiles`.
 * - avatarUrl "" se guarda como NULL (eliminar foto).
 * - Devuelve el perfil completo con su rol real (no un rol por defecto).
 */
export const updateProfile = async (
  userId: string,
  updates: Partial<UserProfile>,
): Promise<UserProfile> => {
  const dbUpdates: Partial<ProfileRow> = {
    ...(updates.full_name !== undefined && { full_name: updates.full_name }),
    ...(updates.email !== undefined && { email: updates.email }),
    ...(updates.avatarUrl !== undefined && {
      avatar_url: updates.avatarUrl || null,
    }),
    ...(updates.telefono !== undefined && { telefono: updates.telefono }),
  };

  const { data, error } = await supabase
    .from("profiles")
    .update({ ...dbUpdates, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .select(PROFILE_SELECT_COLUMNS)
    .single();

  if (error) {
    console.error("Error al actualizar perfil:", error);
    throw new Error(`profiles: ${error.message}`);
  }

  const perfilCompleto = await getProfile(userId);
  return (
    perfilCompleto ??
    mapDbRowToProfile(
      data as unknown as ProfileRow,
      updates.rol ?? "cliente",
      updates.empresaId,
    )
  );
};
