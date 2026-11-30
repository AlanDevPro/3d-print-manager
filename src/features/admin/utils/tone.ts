// src/features/admin/utils/tone.ts
import type { AdminColors, Tone } from "../constants";

export function toneColor(c: AdminColors, tone: Tone): string {
  return tone === "muted" ? c.muted : c[tone];
}
/** Fondo translúcido del color (hex + alpha). */
export function toneBg(c: AdminColors, tone: Tone): string {
  return `${toneColor(c, tone)}22`;
}
