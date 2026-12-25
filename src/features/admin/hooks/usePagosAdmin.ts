import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  confirmarPago,
  listarPagos,
  rechazarPago,
} from "../services/suscripcionesAdminService";
import type { EstadoPago } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePagosAdmin(filtro: EstadoPago | "todos") {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, reload, reloadSilent, ...estado } = useAsyncData(
    () => listarPagos(filtro),
    [session?.user?.id, esAdmin, filtro],
    {
      enabled: habilitado,
      label: "admin-pagos",
    },
  );

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    pagos: data ?? [],
    busyId,
    reload,
    confirmar: (id: string) => ejecutar(id, () => confirmarPago(id)),
    rechazar: (id: string, motivo?: string) =>
      ejecutar(id, () => rechazarPago(id, motivo)),
    ...estado,
  };
}
