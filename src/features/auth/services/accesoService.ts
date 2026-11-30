import { supabase } from "../../../../supabase/client";
import {
  ROLES_PLATAFORMA,
  type AccesoUsuario,
  type DestinoAcceso,
  type EstadoMembresia,
  type MembresiaEmpresa,
  type ProfileUsuario,
  type RolPlataforma,
} from "../types/acceso.types";
import { asegurarPerfilCliente } from "./perfilProvisionService";

const PROFILE_COLUMNS = "id, email, full_name, avatar_url, rol_plataforma";

function normalizarRol(valor: unknown): RolPlataforma {
  return ROLES_PLATAFORMA.includes(valor as RolPlataforma)
    ? (valor as RolPlataforma)
    : "cliente";
}

async function consultarPerfil(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle(); // no lanza error si la fila aún no existe
  if (error) throw new Error(`No se pudo leer tu perfil: ${error.message}`);
  return data;
}

async function obtenerPerfil(userId: string): Promise<ProfileUsuario> {
  let data = await consultarPerfil(userId);

  // Red de seguridad: si el trigger no creó el perfil, lo provisionamos.
  if (!data) {
    await asegurarPerfilCliente();
    data = await consultarPerfil(userId);
  }
  if (!data) throw new Error("No se encontró el perfil del usuario.");

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    avatarUrl: data.avatar_url,
    rolPlataforma: normalizarRol(data.rol_plataforma),
  };
}

async function obtenerMembresias(userId: string): Promise<MembresiaEmpresa[]> {
  // Consulta adaptada a las columnas reales de la tabla empresas: nombre_comercial
  const { data, error } = await supabase
    .from("empresa_miembros")
    .select("id, empresa_id, rol, estado, empresas:empresa_id ( id, nombre_comercial, logo_url )")
    .eq("user_id", userId);

  if (error) throw new Error(`No se pudo leer tus empresas: ${error.message}`);

  return (data ?? []).map((m: any) => {
    const emp = Array.isArray(m.empresas) ? m.empresas[0] : m.empresas;
    return {
      id: m.id,
      empresaId: m.empresa_id,
      rol: m.rol,
      estado: m.estado as EstadoMembresia,
      empresa: emp
        ? { id: emp.id, nombre: emp.nombre_comercial, logoUrl: emp.logo_url }
        : null,
    };
  });
}

/** Regla de negocio pura: fácil de testear. */
export function resolverDestino(
  rol: RolPlataforma,
  membresiaActiva: MembresiaEmpresa | null,
): DestinoAcceso {
  if (rol === "admin") return "PANEL_ADMIN";
  if (membresiaActiva) return "APP_EMPRESA";
  if (rol === "propietario") return "CREAR_EMPRESA";
  return "SIN_EMPRESA_SOLICITUD";
}

export async function obtenerAccesoUsuario(userId: string): Promise<AccesoUsuario> {
  const profile = await obtenerPerfil(userId);

  // El admin no depende de ninguna empresa: evitamos una consulta innecesaria.
  const membresias =
    profile.rolPlataforma === "admin" ? [] : await obtenerMembresias(userId);

  const membresiaActiva = membresias.find((m) => m.estado === "activo") ?? null;

  return {
    profile,
    membresias,
    membresiaActiva,
    destino: resolverDestino(profile.rolPlataforma, membresiaActiva),
  };
}