// src/features/finanzas/utils/fechasRango.ts
// Helpers de fecha en HORA LOCAL (evita el desfase de toISOString en UTC-4).

const pad = (n: number) => String(n).padStart(2, "0");

/** Date -> "YYYY-MM-DD" con la fecha LOCAL (no UTC). */
export function aISOLocal(f: Date): string {
  return `${f.getFullYear()}-${pad(f.getMonth() + 1)}-${pad(f.getDate())}`;
}

/** "YYYY-MM-DD" + N días -> "YYYY-MM-DD". */
export function sumarDias(iso: string, dias: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return aISOLocal(new Date(y, m - 1, d + dias));
}

/** "YYYY-MM-DD" -> instante ISO (UTC) de las 00:00 locales de ese día. */
export function inicioDiaLocal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}
