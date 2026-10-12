// src/features/finanzas/utils/ordenMovimientos.ts

interface ConActividad {
  id: string;
  creadoEn?: string | null;
  actualizadoEn?: string | null;
  fecha?: string | null;
}

const ts = (v?: string | null) => (v ? new Date(v).getTime() || 0 : 0);

/**
 * Más reciente primero, según la última actividad (modificación o creación).
 * Desempate: fecha del movimiento y luego id, para un orden estable.
 */
export function ordenarPorActividad<T extends ConActividad>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const actA = Math.max(ts(a.actualizadoEn), ts(a.creadoEn));
    const actB = Math.max(ts(b.actualizadoEn), ts(b.creadoEn));
    if (actB !== actA) return actB - actA;

    const fa = ts(a.fecha);
    const fb = ts(b.fecha);
    if (fb !== fa) return fb - fa;

    return b.id.localeCompare(a.id);
  });
}
