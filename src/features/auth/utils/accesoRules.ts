export const ROLES = {
  PROPIETARIO: "propietario",
  EMPLEADO: "empleado",
  CLIENTE: "cliente",
} as const;

// Ajusta estos valores a los que realmente usas en empresa_miembros.estado
const ESTADOS_ACTIVOS = ["activo", "active", "aprobado"];

export const normalizarTexto = (valor?: string | null): string =>
  (valor ?? "").trim().toLowerCase();

// Estado vacío/null se considera activo
export const esEstadoActivo = (estado?: string | null): boolean => {
  const e = normalizarTexto(estado);
  return e === "" || ESTADOS_ACTIVOS.includes(e);
};