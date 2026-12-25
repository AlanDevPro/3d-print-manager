import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type Mode = "initial" | "refresh" | "silent";

export interface UseAsyncDataOptions {
  /** Recarga en silencio cada vez que la pantalla vuelve a tener foco. */
  reloadOnFocus?: boolean;
  /** Permite pausar la carga hasta que exista sesión o contexto listo (por defecto true). */
  enabled?: boolean;
  /** Etiqueta opcional para identificar qué consulta falló en los logs. */
  label?: string;
}

const UNAUTHORIZED_PG_CODE = "P0001";

function isUnauthorizedError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; message?: unknown; name?: unknown };
  if (
    record.name === "AdminAccessError" ||
    record.name === "DashboardAccessError"
  ) {
    return true;
  }
  const codeMatch =
    record.code === UNAUTHORIZED_PG_CODE || record.code === "UNAUTHORIZED";
  const messageMatch =
    typeof record.message === "string" &&
    record.message.toLowerCase().includes("no autorizado");
  return codeMatch || (record.code === UNAUTHORIZED_PG_CODE && messageMatch);
}

export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: ReadonlyArray<unknown> = [],
  { reloadOnFocus = true, enabled = true, label }: UseAsyncDataOptions = {},
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const loadedOnce = useRef(false);
  const requestSeq = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestSeq.current += 1;
    };
  }, []);

  const load = useCallback(
    async (mode: Mode) => {
      if (!enabledRef.current) {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
          setError(null);
        }
        return;
      }

      const seq = ++requestSeq.current;

      if (mountedRef.current) {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);
      }

      try {
        const result = await fetcherRef.current();
        if (!mountedRef.current || seq !== requestSeq.current) return;
        if (!enabledRef.current) return;

        setData(result);
        setError(null);
        loadedOnce.current = true;
      } catch (e: unknown) {
        if (!mountedRef.current || seq !== requestSeq.current) return;
        if (!enabledRef.current) return;

        const errObj = e as {
          name?: string;
          message?: string;
          code?: string;
          details?: string | null;
          hint?: string | null;
          stack?: string;
        };

        const unauthorized = isUnauthorizedError(e);
        const resolvedName =
          errObj?.name ?? (e instanceof Error ? e.name : "Error");
        const resolvedMessage =
          errObj?.message ??
          (e instanceof Error ? e.message : String(e ?? "Error inesperado"));
        const resolvedStack =
          errObj?.stack ?? (e instanceof Error ? e.stack : undefined);

        console.error("🔥 [useAsyncData - ERROR DETALLADO]:", {
          label: label ?? "sin-etiqueta",
          unauthorized,
          name: resolvedName,
          message: resolvedMessage,
          code: errObj?.code ?? null,
          details: errObj?.details ?? null,
          hint: errObj?.hint ?? null,
          stack: resolvedStack ?? null,
          rawError: e,
        });

        let errorMessage = resolvedMessage;

        if (unauthorized && !errObj?.message) {
          errorMessage =
            "Sesión no autorizada para consultar estos datos. Verifica tu sesión o permisos en el servidor.";
        } else if (errObj?.code) {
          errorMessage = `[${errObj.code}]: ${errorMessage}${
            errObj.details ? ` (${errObj.details})` : ""
          }`;
        }

        setError(errorMessage);
      } finally {
        if (mountedRef.current && seq === requestSeq.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [label],
  );

  useEffect(() => {
    if (!enabled) {
      requestSeq.current += 1;
      setLoading(false);
      setRefreshing(false);
      setError(null);
      return;
    }

    void load("initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, load, ...deps]);

  useFocusEffect(
    useCallback(() => {
      if (enabledRef.current && reloadOnFocus && loadedOnce.current) {
        void load("silent");
      }
    }, [load, reloadOnFocus]),
  );

  const reload = useCallback(() => {
    if (!enabledRef.current) return Promise.resolve();
    return load("refresh");
  }, [load]);

  const reloadSilent = useCallback(() => {
    if (!enabledRef.current) return Promise.resolve();
    return load("silent");
  }, [load]);

  return {
    data,
    loading,
    refreshing,
    error,
    reload,
    reloadSilent,
  };
}
