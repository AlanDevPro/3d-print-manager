// src/features/materiales/hooks/useMaterialesTaller.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "../../../../supabase/client";
import {
  getConfiguracionEmpresa,
  getEmpresaIdByUserId,
  getImpresorasActivas,
  getMaterialesActivos,
  getReglasMargenGanancia,
} from "../services/materialesService";
import type {
  ConfiguracionEmpresa,
  Impresora,
  Material,
  ReglaMargenGanancia,
} from "../types";

async function obtenerRolActivoEnEmpresa(
  userId: string,
  empresaId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("empresa_miembros")
    .select("rol")
    .eq("user_id", userId)
    .eq("empresa_id", empresaId)
    .eq("estado", "activo")
    .maybeSingle();

  if (error) {
    throw new Error(
      `No se pudo verificar tu rol en la empresa: ${error.message}`,
    );
  }

  return data?.rol ?? null;
}

export function useMaterialesTaller() {
  const { user, initialized } = useAuth();
  const instanceId = useId().replace(/:/g, "");

  const [materiales, setMateriales] = useState<Material[]>([]);
  const [impresoras, setImpresoras] = useState<Impresora[]>([]);
  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEmpresa | null>(null);
  const [reglasMargen, setReglasMargen] = useState<ReglaMargenGanancia[]>([]);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [rol, setRol] = useState<string | null>(null);

  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Evita cargas concurrentes: si ya hay una en curso, se reutiliza la misma promesa.
  const enCursoRef = useRef<Promise<void> | null>(null);

  const userId = user?.id ?? null;

  const cargarDatos = useCallback((): Promise<void> => {
    if (!initialized) return Promise.resolve();
    if (enCursoRef.current) return enCursoRef.current;

    const tarea = (async () => {
      if (!userId) {
        setEmpresaId(null);
        setRol(null);
        setMateriales([]);
        setImpresoras([]);
        setConfiguracion(null);
        setReglasMargen([]);
        setError(null);
        setCargando(false);
        return;
      }

      setCargando(true);
      setError(null);

      try {
        const activeEmpresaId = await getEmpresaIdByUserId(userId);
        const rolActivo = await obtenerRolActivoEnEmpresa(
          userId,
          activeEmpresaId,
        );

        const [mats, imps, cfg, reglas] = await Promise.all([
          getMaterialesActivos(activeEmpresaId),
          getImpresorasActivas(activeEmpresaId),
          getConfiguracionEmpresa(activeEmpresaId),
          getReglasMargenGanancia(activeEmpresaId),
        ]);

        setEmpresaId(activeEmpresaId);
        setRol(rolActivo);
        setMateriales(mats);
        setImpresoras(imps);
        setConfiguracion(cfg);
        setReglasMargen(reglas);
      } catch (e: unknown) {
        const mensajeError =
          e instanceof Error
            ? e.message
            : "Error cargando los recursos del taller";
        console.error("[useMaterialesTaller] Error en cargarDatos:", e);
        setError(mensajeError);
        setMateriales([]);
        setImpresoras([]);
        setConfiguracion(null);
        setReglasMargen([]);
        setEmpresaId(null);
        setRol(null);
      } finally {
        setCargando(false);
      }
    })().finally(() => {
      enCursoRef.current = null;
    });

    enCursoRef.current = tarea;
    return tarea;
  }, [userId, initialized]);

  // Referencia siempre actualizada → `recargar` tiene identidad estable.
  const cargarDatosRef = useRef(cargarDatos);
  cargarDatosRef.current = cargarDatos;
  const recargar = useCallback(() => cargarDatosRef.current(), []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  /* ---------------- REALTIME ---------------- */
  useEffect(() => {
    if (!empresaId) return;

    let activo = true;

    const refrescar = async (fn: () => Promise<void>, etiqueta: string) => {
      if (!activo) return;
      try {
        await fn();
      } catch (err) {
        console.error(`[Realtime] Error refrescando ${etiqueta}:`, err);
      }
    };

    const filtro = `empresa_id=eq.${empresaId}`;
    const prefijoTopic = `taller_changes_${empresaId}_${instanceId}`;

    // Limpia cualquier instancia previa con el mismo prefijo de esta hook-instance
    for (const existente of supabase.getChannels()) {
      if (existente.topic.includes(prefijoTopic)) {
        void supabase.removeChannel(existente);
      }
    }

    const channel = supabase
      .channel(`${prefijoTopic}_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "filamentos", filter: filtro },
        () =>
          refrescar(
            async () => setMateriales(await getMaterialesActivos(empresaId)),
            "filamentos",
          ),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "impresoras", filter: filtro },
        () =>
          refrescar(
            async () => setImpresoras(await getImpresorasActivas(empresaId)),
            "impresoras",
          ),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "configuracion_empresa",
          filter: filtro,
        },
        () =>
          refrescar(
            async () =>
              setConfiguracion(await getConfiguracionEmpresa(empresaId)),
            "configuración",
          ),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reglas_margen_ganancia",
          filter: filtro,
        },
        () =>
          refrescar(
            async () =>
              setReglasMargen(await getReglasMargenGanancia(empresaId)),
            "reglas de margen",
          ),
      )
      .subscribe((status, err) => {
        if (!activo) return;
        if (err && !(err.message || "").includes("socket closed: 1000")) {
          console.error("[Realtime] Error en el canal de Supabase:", err);
        } else if (__DEV__) {
          console.log(`[Realtime] Estado del canal (${empresaId}):`, status);
        }
      });

    return () => {
      activo = false;
      void supabase.removeChannel(channel);
    };
  }, [empresaId, instanceId]);

  const puedeGestionarTaller = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

  return {
    empresaId,
    rol,
    puedeGestionarTaller,
    materiales,
    impresoras,
    configuracion,
    reglasMargen,
    cargando: cargando || !initialized,
    error,
    recargar,
  };
}
