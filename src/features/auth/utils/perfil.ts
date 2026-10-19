import type { ErroresPerfil, PerfilDraft } from "../types";

export function validarPerfil({
  nombre,
  telefono,
}: PerfilDraft): ErroresPerfil {
  const errores: ErroresPerfil = {};

  if (nombre.trim().length < 2) {
    errores.nombre = "Ingresa tu nombre completo.";
  }

  const tel = telefono.trim();
  if (tel) {
    const digitos = tel.replace(/\D/g, "");
    const formatoValido = /^\+?[\d\s-]+$/.test(tel);
    if (!formatoValido || digitos.length < 7 || digitos.length > 15) {
      errores.telefono = "Ingresa un teléfono válido (7 a 15 dígitos).";
    }
  }

  return errores;
}

export function tieneErrores(errores: ErroresPerfil): boolean {
  return Object.values(errores).some(Boolean);
}

export function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "U";
  const primera = partes[0][0] ?? "";
  const segunda = partes.length > 1 ? (partes[1][0] ?? "") : "";
  return (primera + segunda).toUpperCase();
}
