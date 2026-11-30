// src/features/admin/hooks/usePropietariosAdmin.ts
import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarPropietarios, setUsuarioActivo } from "../services/propietariosAdminService";
import { useAdminAccion } from "./useAdminAccion";

export function usePropietariosAdmin(busqueda: string) {
  const { data, reload, reloadSilent, ...estado } = useAsyncData(listarPropietarios);
  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  const propietarios = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = data ?? [];
    return q ? lista.filter((p) => [p.nombre, p.email, p.telefono].some((v) => v.toLowerCase().includes(q))) : lista;
  }, [data, busqueda]);

  return {
    propietarios,
    busyId,
    reload,
    setActivo: (id: string, activo: boolean, motivo?: string) => ejecutar(id, () => setUsuarioActivo(id, activo, motivo)),
    ...estado,
  };
}
