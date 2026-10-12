// src/features/finanzas/utils/fechasComparacion.ts
// Admite "2026-09-16", "2026-09-16T10:20:00Z" (timestamptz) o "16/09/2026".
// Si trae hora, se convierte al día LOCAL del usuario.

import { aISOLocal } from "./fechasRango";

export function normalizarISO(fecha: string): string {
  if (!fecha) return "";

  if (fecha.includes("/")) {
    const [d, m, y] = fecha.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Solo fecha (tipo `date`): no hay zona horaria que convertir.
  if (fecha.length <= 10) return fecha;

  // Con hora (timestamptz): pasar al día local.
  const d = new Date(fecha);
  return Number.isNaN(d.getTime()) ? fecha.slice(0, 10) : aISOLocal(d);
}

export function esMismaFechaIso(fecha: string, iso: string): boolean {
  return normalizarISO(fecha) === iso;
}

export function diaDelMesDeFecha(fecha: string): number {
  return Number(normalizarISO(fecha).split("-")[2]);
}
