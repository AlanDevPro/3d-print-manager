// src/features/admin/hooks/useEmpresasAdmin.ts
import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarEmpresas } from "../services/empresasAdminService";
import type { EstadoSuscripcion } from "../types";

export function useEmpresasAdmin(filtro: EstadoSuscripcion | "todas", busqueda: string) {
  const { data, ...estado } = useAsyncData(() => listarEmpresas(filtro), [filtro]);

  const empresas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = data ?? [];
    if (!q) return lista;
    return lista.filter((e) =>
      [e.nombre, e.propietarioNombre, e.propietarioEmail, e.nit, e.ciudad].some((v) => v.toLowerCase().includes(q)),
    );
  }, [data, busqueda]);

  return { empresas, total: data?.length ?? 0, ...estado };
}
