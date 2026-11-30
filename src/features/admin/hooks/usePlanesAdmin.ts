// src/features/admin/hooks/usePlanesAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { actualizarPlan, listarPlanes } from "../services/suscripcionesAdminService";
import type { Plan } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePlanesAdmin(soloActivos = false) {
  const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarPlanes(soloActivos), [soloActivos]);
  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    planes: data ?? [],
    busyId,
    reload,
    actualizar: (id: string, cambios: Partial<Pick<Plan, "precio" | "activo" | "duracionDias" | "nombre">>) =>
      ejecutar(id, () => actualizarPlan(id, cambios)),
    ...estado,
  };
}
