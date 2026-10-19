import type { useTheme } from "@/hooks/useTheme";

export type AppTheme = ReturnType<typeof useTheme>["theme"];

/** Colores con fallback: ajusta las claves a las de tu theme si difieren. */
export function paleta(theme: AppTheme) {
  const t = theme as unknown as Record<string, string | undefined>;
  return {
    fondo: t.bgPrimary ?? "#ffffff",
    superficie: t.bgSecondary ?? t.bgCard ?? t.card ?? t.bgPrimary ?? "#ffffff",
    borde: t.border ?? t.borderColor ?? "rgba(128,128,128,0.25)",
    texto: t.textPrimary ?? t.text ?? "#111111",
    textoSecundario: t.textSecondary ?? "#888888",
    primario: t.primary ?? "#6366f1",
    textoSobrePrimario: "#ffffff",
    exito: t.success ?? "#16a34a",
    alerta: t.warning ?? "#d97706",
    peligro: t.danger ?? t.error ?? "#dc2626",
  };
}
