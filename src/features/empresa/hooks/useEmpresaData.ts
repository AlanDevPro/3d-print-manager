//src/features/empresa/hooks/useEmpresaData.ts
import { useCallback, useEffect, useState } from "react";
import { mapDbToEmpresa } from "../mappers/empresaMapper";
import {
  guardarEmpresaService,
  obtenerEmpresa,
} from "../services/empresaService";
import { EMPRESA_VACIA, type EmpresaCambios, type EmpresaInfo } from "../types";

export function useEmpresaData() {
  const [empresa, setEmpresa] = useState<EmpresaInfo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recargarEmpresa = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const db = await obtenerEmpresa();
      setEmpresa(db ? mapDbToEmpresa(db) : null);
    } catch (e: any) {
      console.error("❌ [useEmpresaData] Error al obtener la empresa:", e);
      setError(e?.message ?? "Error al cargar la empresa");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargarEmpresa();
  }, [recargarEmpresa]);

  /** Fusiona los cambios parciales con lo ya guardado y persiste. Lanza si falla. */
  const guardar = useCallback(
    async (cambios: EmpresaCambios) => {
      setGuardando(true);
      try {
        const base = empresa ?? EMPRESA_VACIA;
        const guardada = await guardarEmpresaService({ ...base, ...cambios });
        setEmpresa(mapDbToEmpresa(guardada));
      } finally {
        setGuardando(false);
      }
    },
    [empresa],
  );

  return {
    empresa,
    empresaId: empresa?.id ?? null,
    cargando,
    guardando,
    error,
    guardar,
    recargarEmpresa,
  };
}

export type UseEmpresaDataReturn = ReturnType<typeof useEmpresaData>;
