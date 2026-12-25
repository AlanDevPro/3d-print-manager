import { mapDbToParametros } from "@/features/parametros/mappers/parametrosMapper";
import {
  PARAMETROS_VACIOS,
  ParametrosOperativos,
} from "@/features/parametros/types";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../../supabase/client";

export interface DatosTallerCompletos {
  configuracion: any | null;
  impresoras: any[];
  filamentos: any[];
  reglasMargen: any[];
}

export async function cargarDatosTaller(
  empresaId: string,
): Promise<DatosTallerCompletos> {
  if (!empresaId) {
    return {
      configuracion: null,
      impresoras: [],
      filamentos: [],
      reglasMargen: [],
    };
  }

  const [configRes, impresorasRes, filamentosRes, reglasRes] =
    await Promise.all([
      supabase
        .from("configuracion_empresa")
        .select("*")
        .eq("empresa_id", empresaId)
        .maybeSingle(),
      supabase
        .from("impresoras")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("marca", { ascending: true }),
      supabase
        .from("filamentos")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("material", { ascending: true }),
      supabase
        .from("reglas_margen_ganancia")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("nombre", { ascending: true }),
    ]);

  if (configRes.error && configRes.error.code !== "PGRST116") {
    throw configRes.error;
  }
  if (impresorasRes.error) {
    throw impresorasRes.error;
  }
  if (filamentosRes.error) {
    throw filamentosRes.error;
  }
  if (reglasRes.error) {
    throw reglasRes.error;
  }

  const impresorasFiltradas = (impresorasRes.data ?? []).filter(
    (item: any) =>
      item.activa !== false &&
      item.is_active !== false &&
      item.deleted_at == null,
  );

  const filamentosFiltrados = (filamentosRes.data ?? []).filter(
    (item: any) => item.activo !== false && item.is_active !== false,
  );

  return {
    configuracion: configRes.data ?? null,
    impresoras: impresorasFiltradas,
    filamentos: filamentosFiltrados,
    reglasMargen: reglasRes.data ?? [],
  };
}

interface ConfiguracionTallerContextValue {
  parametros: ParametrosOperativos;
  configuracionRaw: any | null;
  filamentos: any[];
  impresorasRaw: any[];
  cargando: boolean;
  error: string | null;
  recargar: () => Promise<void>;
  actualizarParametrosLocal: (parametros: ParametrosOperativos) => void;
}

export interface ConfiguracionTallerProviderProps {
  empresaId?: string | null;
  children: React.ReactNode;
}

const ConfiguracionTallerContext =
  createContext<ConfiguracionTallerContextValue | null>(null);

export function ConfiguracionTallerProvider({
  empresaId,
  children,
}: ConfiguracionTallerProviderProps) {
  const [parametros, setParametros] =
    useState<ParametrosOperativos>(PARAMETROS_VACIOS);
  const [configuracionRaw, setConfiguracionRaw] = useState<any | null>(null);
  const [filamentos, setFilamentos] = useState<any[]>([]);
  const [impresorasRaw, setImpresorasRaw] = useState<any[]>([]);
  const [cargando, setCargando] = useState<boolean>(Boolean(empresaId));
  const [error, setError] = useState<string | null>(null);

  const resetEstadoTaller = useCallback(() => {
    setConfiguracionRaw(null);
    setParametros(PARAMETROS_VACIOS);
    setFilamentos([]);
    setImpresorasRaw([]);
    setError(null);
    setCargando(false);
  }, []);

  const cargar = useCallback(async () => {
    if (!empresaId) {
      resetEstadoTaller();
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const datos = await cargarDatosTaller(empresaId);
      setConfiguracionRaw(datos.configuracion);
      setParametros(
        mapDbToParametros(
          datos.configuracion,
          datos.impresoras,
          datos.reglasMargen,
        ),
      );
      setFilamentos(datos.filamentos);
      setImpresorasRaw(datos.impresoras);
    } catch (err: any) {
      console.error("❌ [ConfiguracionTallerContext] Error al cargar:", err);
      setError(err?.message ?? "Error al cargar configuración del taller.");
    } finally {
      setCargando(false);
    }
  }, [empresaId, resetEstadoTaller]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!empresaId) return;

    const channel = supabase
      .channel(`taller-realtime-${empresaId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reglas_margen_ganancia",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => {
          void cargar();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "configuracion_empresa",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => {
          void cargar();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "impresoras",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => {
          void cargar();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [empresaId, cargar]);

  const actualizarParametrosLocal = useCallback(
    (nuevos: ParametrosOperativos) => {
      setParametros(nuevos);
    },
    [],
  );

  return (
    <ConfiguracionTallerContext.Provider
      value={{
        parametros,
        configuracionRaw,
        filamentos,
        impresorasRaw,
        cargando,
        error,
        recargar: cargar,
        actualizarParametrosLocal,
      }}
    >
      {children}
    </ConfiguracionTallerContext.Provider>
  );
}

export function useConfiguracionTaller() {
  const ctx = useContext(ConfiguracionTallerContext);
  if (!ctx) {
    throw new Error(
      "useConfiguracionTaller debe usarse dentro de ConfiguracionTallerProvider",
    );
  }
  return ctx;
}
