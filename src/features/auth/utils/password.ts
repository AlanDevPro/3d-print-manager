export const MIN_LONGITUD_PASSWORD = 6;

/** Devuelve el mensaje de error o null si todo es válido. */
export function validarCambioPassword(
  actual: string,
  nueva: string,
): string | null {
  if (!actual.trim() || !nueva.trim()) {
    return "Por favor completa todos los campos de contraseña.";
  }
  if (nueva.length < MIN_LONGITUD_PASSWORD) {
    return `La nueva contraseña debe tener al menos ${MIN_LONGITUD_PASSWORD} caracteres.`;
  }
  if (nueva === actual) {
    return "La nueva contraseña debe ser distinta a la actual.";
  }
  return null;
}
