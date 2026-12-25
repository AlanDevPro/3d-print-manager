import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  aprobarSolicitudPropietario,
  listarSolicitudes,
  rechazarSolicitudPropietario,
} from "../services/solicitudesAdminService";
import type { EstadoSolicitud } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useSolicitudesAdmin(filtro: EstadoSolicitud | "todas") {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, reload, reloadSilent, ...estado } = useAsyncData(
    () => listarSolicitudes(filtro),
    [session?.user?.id, esAdmin, filtro],
    {
      enabled: habilitado,
      label: "admin-solicitudes",
    },
  );

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    solicitudes: data ?? [],
    reload,
    busyId,
    aprobar: (id: string) =>
      ejecutar(id, () => aprobarSolicitudPropietario(id)),
    rechazar: (id: string, motivo?: string) =>
      ejecutar(id, () => rechazarSolicitudPropietario(id, motivo)),
    ...estado,
  };
}
