// src/features/cotizacion/hooks/useCotizacionItemsHistorial.ts
import { useCallback, useEffect, useRef, useState } from "react";
import {
    buscarCotizacionItemsPorNombre,
    obtenerCotizacionItemsRecientes,
} from "../services/cotizacionItemsHistorialService";
import type { CotizacionItemHistorial } from "../types";

export function useCotizacionItemsHistorial(empresaId?: string | null) {
  const [recientes, setRecientes] = useState<CotizacionItemHistorial[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(false);
  const [resultadosBusqueda, setResultadosBusqueda] = useState<
    CotizacionItemHistorial[]
  >([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cargarRecientes = useCallback(async () => {
    if (!empresaId) return;
    setCargandoRecientes(true);
    setError(null);
    try {
      const data = await obtenerCotizacionItemsRecientes(empresaId);
      setRecientes(data);
    } catch (e: unknown) {
      // 🔍 Impresión detallada del error real de Supabase en consola
      console.error("ERROR REAL DE SUPABASE (cargarRecientes):", e);
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo cargar el historial de piezas",
      );
    } finally {
      setCargandoRecientes(false);
    }
  }, [empresaId]);

  useEffect(() => {
    cargarRecientes();
  }, [cargarRecientes]);

  const buscar = useCallback(
    (texto: string) => {
      setQuery(texto);
      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!texto.trim()) {
        setResultadosBusqueda([]);
        return;
      }
      if (!empresaId) return;

      debounceRef.current = setTimeout(async () => {
        setBuscando(true);
        setError(null);
        try {
          const data = await buscarCotizacionItemsPorNombre(empresaId, texto);
          setResultadosBusqueda(data);
        } catch (e: unknown) {
          // 🔍 Impresión detallada del error real de Supabase en consola
          console.error("ERROR REAL DE SUPABASE (buscar):", e);
          setError(
            e instanceof Error
              ? e.message
              : "No se pudo buscar piezas anteriores",
          );
        } finally {
          setBuscando(false);
        }
      }, 350);
    },
    [empresaId],
  );

  const limpiarBusqueda = useCallback(() => {
    setQuery("");
    setResultadosBusqueda([]);
  }, []);

  return {
    recientes,
    cargandoRecientes,
    query,
    resultadosBusqueda,
    buscando,
    buscar,
    limpiarBusqueda,
    error,
    recargarRecientes: cargarRecientes,
  };
}
