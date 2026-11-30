// src/features/admin/hooks/usePagosAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { confirmarPago, listarPagos, rechazarPago } from "../services/suscripcionesAdminService";
import type { EstadoPago } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePagosAdmin(filtro: EstadoPago | "todos") {
  const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarPagos(filtro), [filtro]);
  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    pagos: data ?? [],
    busyId,
    reload,
    confirmar: (id: string) => ejecutar(id, () => confirmarPago(id)),
    rechazar: (id: string, motivo?: string) => ejecutar(id, () => rechazarPago(id, motivo)),
    ...estado,
  };
}
