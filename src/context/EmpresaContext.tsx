// src/context/EmpresaContext.tsx
import { mapDbToEmpresa } from "@/features/empresa/mappers/empresaMapper";
import {
  guardarEmpresaService,
  resolverEmpresaActualUsuario,
} from "@/features/empresa/services/empresaService";
import type { EmpresaInfo } from "@/features/empresa/types";
import {
  esRolStaffEmpresa,
  type RolStaffEmpresa,
} from "@/features/empresa/utils/roles";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "../../supabase/client";

export type RolEmpresa = RolStaffEmpresa | string;

interface EmpresaContextValue {
  empresa: EmpresaInfo | null;
  empresaId: string | null;
  rol: RolEmpresa | null;
  esStaff: boolean;
  cargando: boolean;
  guardando: boolean;
  error: string | null;
  recargarEmpresa: () => Promise<void>;
  guardar: (nuevaInfo: EmpresaInfo) => Promise<void>;
}

interface EmpresaProviderProps {
  children: React.ReactNode;
  userId?: string | null;
}

const EmpresaContext = createContext<EmpresaContextValue | null>(null);

export function EmpresaProvider({ children, userId }: EmpresaProviderProps) {
  const [empresa, setEmpresa] = useState<EmpresaInfo | null>(null);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [rol, setRol] = useState<RolEmpresa | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [guardando, setGuardando] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const cargarEmpresaActual = useCallback(async () => {
    if (!userId) {
      setEmpresa(null);
      setEmpresaId(null);
      setRol(null);
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const resuelta = await resolverEmpresaActualUsuario(userId);

      if (!resuelta?.empresaId || !resuelta.empresa) {
        setEmpresa(null);
        setEmpresaId(null);
        setRol(null);
        setError("El usuario no pertenece a ninguna empresa activa");
        return;
      }

      setEmpresaId(resuelta.empresaId);
      setRol((resuelta.rol as RolEmpresa) ?? null);

      const empresaMapeada = mapDbToEmpresa(resuelta.empresa);

      setEmpresa({
        ...empresaMapeada,
        id: resuelta.empresa.id,
      });
    } catch (e: any) {
      console.error("❌ [EmpresaContext] Error al cargar la empresa:", e);
      setError(e?.message ?? "Error al cargar los datos de la empresa");
    } finally {
      setCargando(false);
    }
  }, [userId]);

  const guardar = useCallback(
    async (nuevaInfo: EmpresaInfo) => {
      if (!empresaId) {
        throw new Error("No hay un ID de empresa activo para actualizar.");
      }

      if (!esRolStaffEmpresa(rol)) {
        throw new Error(
          "Solo propietarios y empleados activos de la empresa pueden modificar los datos de la empresa.",
        );
      }

      setGuardando(true);
      setError(null);

      try {
        const empresaActualizada = await guardarEmpresaService({
          ...nuevaInfo,
          id: empresaId,
        });

        const empresaMapeada = mapDbToEmpresa(empresaActualizada);

        setEmpresa({
          ...empresaMapeada,
          id: empresaActualizada.id,
          ubicacionUrl:
            empresaMapeada.ubicacionUrl ?? nuevaInfo.ubicacionUrl ?? null,
        });
      } catch (e: any) {
        console.error("❌ [EmpresaContext] Error al guardar la empresa:", e);
        setError(e?.message ?? "Error al guardar los cambios de la empresa");
        throw e;
      } finally {
        setGuardando(false);
      }
    },
    [empresaId, rol],
  );

  useEffect(() => {
    cargarEmpresaActual();
  }, [cargarEmpresaActual]);

  useEffect(() => {
    if (!empresaId) return;

    const channel = supabase
      .channel(`empresa-realtime-${empresaId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "empresas",
          filter: `id=eq.${empresaId}`,
        },
        () => {
          cargarEmpresaActual();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [empresaId, cargarEmpresaActual]);

  const esStaff = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

  return (
    <EmpresaContext.Provider
      value={{
        empresa,
        empresaId,
        rol,
        esStaff,
        cargando,
        guardando,
        error,
        recargarEmpresa: cargarEmpresaActual,
        guardar,
      }}
    >
      {children}
    </EmpresaContext.Provider>
  );
}

export function useEmpresa() {
  const context = useContext(EmpresaContext);
  if (!context) {
    throw new Error(
      "useEmpresa debe ser utilizado dentro de un EmpresaProvider",
    );
  }
  return context;
}

export const useEmpresaActual = useEmpresa;
