// src/features/suscripcion/hooks/useAccesoEmpresa.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { obtenerMiAcceso } from "../services/accesoSuscripcionService";
import type { AccesoEmpresa } from "../types";

const REFRESCO_MS = 5 * 60 * 1000;

/**
 * Consulta el acceso al montar, al volver la app a primer plano y cada 5 min,
 * así un bloqueo del admin se aplica sin que el usuario reinicie la app.
 * Útil también para deshabilitar acciones puntuales: `if (!acceso?.tieneAcceso) return;`
 */
export function useAccesoEmpresa() {
  const [acceso, setAcceso] = useState<AccesoEmpresa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activo = useRef(true);

  const refrescar = useCallback(async () => {
    try {
      const a = await obtenerMiAcceso();
      if (activo.current) { setAcceso(a); setError(null); }
    } catch (e) {
      if (activo.current) setError(e instanceof Error ? e.message : "No se pudo verificar el acceso");
    } finally {
      if (activo.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    activo.current = true;
    void refrescar();
    const timer = setInterval(() => void refrescar(), REFRESCO_MS);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void refrescar(); });
    return () => { activo.current = false; clearInterval(timer); sub.remove(); };
  }, [refrescar]);

  return { acceso, loading, error, refrescar };
}
