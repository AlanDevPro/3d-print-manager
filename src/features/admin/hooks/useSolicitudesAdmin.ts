// src/features/admin/hooks/useSolicitudesAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { aprobarSolicitudPropietario, listarSolicitudes, rechazarSolicitudPropietario } from "../services/solicitudesAdminService";
import type { EstadoSolicitud } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useSolicitudesAdmin(filtro: EstadoSolicitud | "todas") {
  const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarSolicitudes(filtro), [filtro]);
  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    solicitudes: data ?? [],
    reload,
    busyId,
    aprobar: (id: string) => ejecutar(id, () => aprobarSolicitudPropietario(id)),
    rechazar: (id: string, motivo?: string) => ejecutar(id, () => rechazarSolicitudPropietario(id, motivo)),
    ...estado,
  };
}
