export function traducirErrorAuth(err: unknown, fallback: string): string {
  const raw =
    (err as { message?: string } | null)?.message?.toLowerCase() ?? "";

  if (!raw) return fallback;
  if (raw.includes("invalid login credentials"))
    return "Correo o contraseña incorrectos";
  if (raw.includes("user already registered"))
    return "Este correo ya está registrado";
  if (raw.includes("email not confirmed"))
    return "Debes confirmar tu correo antes de iniciar sesión";
  if (raw.includes("password should be at least"))
    return "La contraseña debe tener al menos 6 caracteres";
  if (raw.includes("network") || raw.includes("failed to fetch"))
    return "Sin conexión. Revisa tu internet e inténtalo de nuevo";
  if (raw.includes("rate limit") || raw.includes("too many"))
    return "Demasiados intentos. Espera un momento e inténtalo otra vez";

  return (err as { message?: string }).message || fallback;
}