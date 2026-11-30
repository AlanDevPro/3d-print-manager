// src/features/empresa/hooks/useEmpresa.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCallback, useEffect, useState } from "react";
import { mapDbToEmpresa } from "../mappers/empresaMapper";
import { resolverEmpresaActualUsuario } from "../services/empresaService";
import type { EmpresaInfo } from "../types";

export function useEmpresa() {
  const { user, initialized } = useAuth();

  const [empresa, setEmpresa] = useState<EmpresaInfo | null>(null);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [rolEmpresa, setRolEmpresa] = useState<string | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const userId = user?.id ?? null;

  const cargarEmpresa = useCallback(async () => {
    if (!initialized) return;

    if (!userId) {
      setEmpresa(null);
      setEmpresaId(null);
      setRolEmpresa(null);
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      const activa = await resolverEmpresaActualUsuario(userId);
      if (activa?.empresa) {
        setEmpresa(mapDbToEmpresa(activa.empresa));
        setEmpresaId(activa.empresaId);
        setRolEmpresa(activa.rol);
      } else {
        setEmpresa(null);
        setEmpresaId(null);
        setRolEmpresa(null);
      }
    } catch (e: unknown) {
      console.error("[useEmpresa] Error al obtener datos de la empresa:", e);
      setError(e instanceof Error ? e.message : "Error al cargar la empresa");
      setEmpresa(null);
      setEmpresaId(null);
      setRolEmpresa(null);
    } finally {
      setCargando(false);
    }
  }, [userId, initialized]);

  useEffect(() => {
    cargarEmpresa();
  }, [cargarEmpresa]);

  return {
    empresa,
    empresaId,
    rolEmpresa,
    cargando: cargando || !initialized,
    error,
    recargarEmpresa: cargarEmpresa,
  };
}

export type UseEmpresaReturn = ReturnType<typeof useEmpresa>;
