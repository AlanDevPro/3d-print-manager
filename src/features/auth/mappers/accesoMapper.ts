import type {
  AccesoUsuario,
  DestinoAcceso,
  EstadoMembresia,
  MembresiaEmpresa,
  ProfileUsuario,
  RolPlataforma,
} from "../types/acceso.types";

/**
 * Mapea los datos crudos de la empresa provenientes de Supabase.
 */
function mapEmpresa(
  raw: any,
): { id: string; nombre: string; logoUrl?: string | null } | null {
  const e = Array.isArray(raw) ? raw[0] : raw;
  if (!e) return null;
  return {
    id: e.id,
    nombre: e.nombre ?? e.nombre_comercial ?? "",
    logoUrl: e.logo_url ?? null,
  };
}

/**
 * Mapea una fila de membresía de la base de datos al tipo MembresiaEmpresa.
 */
export function mapMembresia(row: any): MembresiaEmpresa {
  return {
    id: row.id,
    empresaId: row.empresa_id,
    rol: row.rol ?? "cliente",
    estado: (row.estado as EstadoMembresia) ?? "inactivo",
    empresa: mapEmpresa(row.empresas),
  };
}

/**
 * Evalúa el perfil y las membresías del usuario para determinar su estructura de acceso y destino.
 */
export function evaluarAcceso(
  profileData: {
    id: string;
    email: string | null;
    full_name: string | null;
    avatar_url?: string | null;
    rol_plataforma: string;
  },
  membresiasRaw: any[],
): AccesoUsuario {
  // 1. Mapear Perfil del usuario
  const profile: ProfileUsuario = {
    id: profileData.id,
    email: profileData.email,
    fullName: profileData.full_name,
    avatarUrl: profileData.avatar_url,
    rolPlataforma: (profileData.rol_plataforma as RolPlataforma) || "cliente",
  };

  // 2. Mapear Membresías
  const membresias: MembresiaEmpresa[] = (membresiasRaw ?? []).map(mapMembresia);

  // 3. Buscar membresía activa (estado === 'activo')
  const membresiaActiva = membresias.find((m) => m.estado === "activo") ?? null;

  // 4. Determinar el Destino según las reglas profesionales de negocio:
  let destino: DestinoAcceso;

  if (profile.rolPlataforma === "admin") {
    // Regla 1: Administrador general de la plataforma
    destino = "PANEL_ADMIN";
  } else if (profile.rolPlataforma === "propietario" && !membresiaActiva) {
    // Regla 2: Propietario aprobado pero sin empresa creada aún
    destino = "CREAR_EMPRESA";
  } else if (membresiaActiva) {
    // Reglas 3 y 4: Propietario, empleado o cliente con membresía activa en una empresa
    destino = "APP_EMPRESA";
  } else {
    // Regla 5: Usuario cliente sin membresía activa ni empresa vinculada
    destino = "SIN_EMPRESA_SOLICITUD";
  }

  return {
    profile,
    membresias,
    membresiaActiva,
    destino,
  };
}