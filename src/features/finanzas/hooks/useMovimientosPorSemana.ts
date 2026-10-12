// src/features/finanzas/hooks/useMovimientosPorSemana.ts
//
// Ingresos o egresos de la semana lunes-domingo.
// Recibe los `dias` de obtenerDiasSemana() y usa el campo `iso` (texto).

import { DiaSemanaInfo } from "../utils/fechasSemana";
import { TipoMovimiento, useMovimientosPorRango } from "./useMovimientosPorMes";

export function useMovimientosPorSemana(
  tipo: TipoMovimiento,
  dias: Pick<DiaSemanaInfo, "iso">[],
  habilitado = true,
) {
  const desde = dias[0]?.iso ?? "";
  const hasta = dias[dias.length - 1]?.iso ?? "";
  return useMovimientosPorRango(tipo, desde, hasta, habilitado);
}
