import { supabase } from "../../../../supabase/client";
import { mapSolicitud } from "../mappers/solicitudMapper";
import type {
  NuevaSolicitudInput,
  SolicitudCreada,
  SolicitudPropietario,
} from "../types/solicitud.types";

/**
 * Crea (o recupera, si ya hay una pendiente) la solicitud para ser propietario.
 * La RPC es idempotente y completa los datos del solicitante desde su perfil.
 */
export async function crearSolicitudPropietario(
  input: NuevaSolicitudInput,
): Promise<SolicitudCreada> {
  const { data, error } = await supabase.rpc("crear_solicitud_propietario", {
    p_canal: input.canal,
    p_mensaje: input.mensaje ?? null,
    p_nombre_empresa: input.nombreEmpresa ?? null,
    p_telefono: input.telefono ?? null,
    p_ciudad: input.ciudad ?? null,
  });
  if (error) throw error;
  return { ...mapSolicitud(data), yaExistia: Boolean(data?.ya_existia) };
}

/** Última solicitud del usuario autenticado (para mostrar su estado). */
export async function obtenerMiUltimaSolicitud(): Promise<SolicitudPropietario | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("solicitudes_propietario")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? mapSolicitud(data) : null;
}

/** Crea la empresa del propietario (RPC atómica). */
export async function crearNuevaEmpresa(datos: {
  nombreComercial: string;
  nit?: string;
  razonSocial?: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
}) {
  const { data, error } = await supabase.rpc("crear_empresa", {
    p_nombre_comercial: datos.nombreComercial,
    p_nit: datos.nit ?? null,
    p_razon_social: datos.razonSocial ?? null,
    p_telefono: datos.telefono ?? null,
    p_direccion: datos.direccion ?? null,
    p_ciudad: datos.ciudad ?? null,
  });
  if (error) throw error;
  return data as string;
}