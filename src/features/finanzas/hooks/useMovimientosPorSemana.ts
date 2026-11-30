// src/features/finanzas/hooks/useMovimientosPorSemana.ts
//
// Ingresos o egresos de la semana lunes-domingo.
// Recibe los `dias` de obtenerDiasSemana() y usa el campo `iso` (texto).

import { useEmpresaActual } from "@/context/EmpresaContext";
import { DiaSemanaInfo } from "../utils/fechasSemana";
import { puedeVerFinanzas } from "../utils/finanzasAcceso";
import { TipoMovimiento, useMovimientosPorRango } from "./useMovimientosPorMes";

export function useMovimientosPorSemana(
  tipo: TipoMovimiento,
  dias: Pick<DiaSemanaInfo, "iso">[],
  habilitado = true,
) {
  const { empresaId, rol, cargando: cargandoEmpresa } = useEmpresaActual();
  const desde = dias[0]?.iso ?? "";
  const hasta = dias[dias.length - 1]?.iso ?? "";

  const activo =
    habilitado &&
    !cargandoEmpresa &&
    Boolean(empresaId && puedeVerFinanzas(rol) && desde && hasta);

  return useMovimientosPorRango(tipo, desde, hasta, activo);
}
