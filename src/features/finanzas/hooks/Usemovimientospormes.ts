// src/features/finanzas/hooks/useMovimientosPorMes.ts
//
// Hook base por rango de fechas + envoltorio para un mes puntual.
// El envoltorio de semana vive en useMovimientosPorSemana.ts.

import { useEmpresaActual } from "@/context/EmpresaContext";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mapEgresoDesdeDB, mapIngresoDesdeDB } from "../mappers/finanzasMapper";
import { obtenerEgresos, obtenerIngresos } from "../services/finanzasService";
import { EgresoUI, IngresoUI } from "../types";
import { aISOLocal } from "../utils/fechasRango";
import { puedeVerFinanzas } from "../utils/finanzasAcceso";
import { ordenarPorActividad } from "../utils/ordenMovimientos";

export type TipoMovimiento = "ingreso" | "egreso";

/**
 * Trae y ordena movimientos entre dos fechas locales "YYYY-MM-DD"
 * (ambas inclusivas). `habilitado=false` evita consultas innecesarias.
 */
export function useMovimientosPorRango(
  tipo: TipoMovimiento,
  desde: string,
  hasta: string,
  habilitado = true,
) {
  const { empresaId, rol } = useEmpresaActual();
  const [movimientos, setMovimientos] = useState<(IngresoUI | EgresoUI)[]>([]);
  const [loading, setLoading] = useState(habilitado);
  const [error, setError] = useState<string | null>(null);

  // Evita que una respuesta lenta pise a una más nueva.
  const ultimaPeticion = useRef(0);

  const cargar = useCallback(async () => {
    if (
      !habilitado ||
      !empresaId ||
      !desde ||
      !hasta ||
      !puedeVerFinanzas(rol)
    ) {
      setLoading(false);
      return;
    }

    const id = ++ultimaPeticion.current;
    setLoading(true);
    setError(null);

    try {
      const rows =
        tipo === "ingreso"
          ? (await obtenerIngresos(empresaId, desde, hasta)).map(
              mapIngresoDesdeDB,
            )
          : (await obtenerEgresos(empresaId, desde, hasta)).map(
              mapEgresoDesdeDB,
            );
      if (id === ultimaPeticion.current) setMovimientos(rows);
    } catch (e: any) {
      if (id === ultimaPeticion.current) {
        setError(e?.message ?? "Error al cargar los movimientos");
        setMovimientos([]);
      }
    } finally {
      if (id === ultimaPeticion.current) setLoading(false);
    }
  }, [tipo, desde, hasta, habilitado, empresaId, rol]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const ordenados = useMemo(
    () => ordenarPorActividad(movimientos),
    [movimientos],
  );

  return { movimientos: ordenados, loading, error, refetch: cargar };
}

/** Mes puntual (mes 0-11). */
export function useMovimientosPorMes(
  tipo: TipoMovimiento,
  anio: number,
  mes: number,
  habilitado = true,
) {
  const desde = aISOLocal(new Date(anio, mes, 1));
  const hasta = aISOLocal(new Date(anio, mes + 1, 0)); // último día del mes
  return useMovimientosPorRango(tipo, desde, hasta, habilitado);
}
