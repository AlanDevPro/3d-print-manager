import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCallback, useEffect, useState } from "react";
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

export function useMaterialesTaller() {
  const { user } = useAuth();

  const [materiales, setMateriales] = useState<Material[]>([]);
  const [impresoras, setImpresoras] = useState<Impresora[]>([]);
  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEmpresa | null>(null);
  const [reglasMargen, setReglasMargen] = useState<ReglaMargenGanancia[]>([]);
  const [empresaId, setEmpresaId] = useState<string | null>(null);

  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    if (!user) return;
    setCargando(true);
    setError(null);

    try {
      const activeEmpresaId = await getEmpresaIdByUserId(user.id);
      setEmpresaId(activeEmpresaId);

      const [mats, imps, cfg, reglas] = await Promise.all([
        getMaterialesActivos(activeEmpresaId),
        getImpresorasActivas(activeEmpresaId),
        getConfiguracionEmpresa(activeEmpresaId),
        getReglasMargenGanancia(activeEmpresaId),
      ]);

      setMateriales(mats);
      setImpresoras(imps);
      setConfiguracion(cfg);
      setReglasMargen(reglas);
    } catch (e: any) {
      setError(e.message ?? "Error cargando los recursos del taller");
    } finally {
      setCargando(false);
    }
  }, [user]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // ============================================================================
  // SUSCRIPCIÓN EN TIEMPO REAL (SUPABASE REALTIME)
  // ============================================================================
  useEffect(() => {
    if (!empresaId) return;

    const channel = supabase
      .channel(`taller_changes_${empresaId}`)
      // 1. Cambios en Filamentos / Materiales
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "filamentos",
          filter: `empresa_id=eq.${empresaId}`,
        },
        async () => {
          const matsActualizados = await getMaterialesActivos(empresaId);
          setMateriales(matsActualizados);
        },
      )
      // 2. Cambios en Impresoras
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "impresoras",
          filter: `empresa_id=eq.${empresaId}`,
        },
        async () => {
          const impsActualizadas = await getImpresorasActivas(empresaId);
          setImpresoras(impsActualizadas);
        },
      )
      // 3. Cambios en Configuración de la Empresa
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "configuracion_empresa",
          filter: `empresa_id=eq.${empresaId}`,
        },
        async (payload) => {
          console.log(
            "[Realtime] 🔄 Evento recibido en configuracion_empresa:",
            payload,
          );
          try {
            const cfgActualizada = await getConfiguracionEmpresa(empresaId);
            setConfiguracion(cfgActualizada);
            console.log(
              "[Realtime] ✅ Estado de configuracion actualizado correctamente:",
              cfgActualizada,
            );
          } catch (err) {
            console.error(
              "[Realtime] ❌ Error al recargar configuración tras evento:",
              err,
            );
          }
        },
      )
      // 4. Cambios en Reglas de Margen
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reglas_margen_ganancia",
          filter: `empresa_id=eq.${empresaId}`,
        },
        async () => {
          const reglasActualizadas = await getReglasMargenGanancia(empresaId);
          setReglasMargen(reglasActualizadas);
        },
      )
      .subscribe((status, err) => {
        if (err) {
          const errorMessage = err.message || "";
          // Ignoramos de forma limpia el código 1000 (cierre normal de rutina / heartbeat)
          if (errorMessage.includes("socket closed: 1000")) {
            console.log(
              `[Realtime] ℹ️ Conexión de canal refrescada de forma limpia (Código 1000) para empresa: ${empresaId}`,
            );
          } else {
            console.error(
              "[Realtime] ❌ Error real en la conexión del canal de Supabase:",
              err,
            );
          }
        } else {
          console.log(`[Realtime] 📡 Estado del canal (${empresaId}):`, status);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [empresaId]);

  return {
    empresaId,
    materiales,
    impresoras,
    configuracion,
    reglasMargen,
    cargando,
    error,
    recargar: cargarDatos,
  };
}
