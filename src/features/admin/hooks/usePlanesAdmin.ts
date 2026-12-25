import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  actualizarPlan,
  listarPlanes,
} from "../services/suscripcionesAdminService";
import type { Plan } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePlanesAdmin(soloActivos = false) {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, reload, reloadSilent, ...estado } = useAsyncData(
    () => listarPlanes(soloActivos),
    [session?.user?.id, esAdmin, soloActivos],
    {
      enabled: habilitado,
      label: "admin-planes",
    },
  );

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    planes: data ?? [],
    busyId,
    reload,
    actualizar: (
      id: string,
      cambios: Partial<
        Pick<Plan, "precio" | "activo" | "duracionDias" | "nombre">
      >,
    ) => ejecutar(id, () => actualizarPlan(id, cambios)),
    ...estado,
  };
}
