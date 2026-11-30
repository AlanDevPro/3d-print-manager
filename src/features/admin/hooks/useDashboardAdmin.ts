// src/features/admin/hooks/useDashboardAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarPorVencer, obtenerMetricas } from "../services/dashboardAdminService";

export function useDashboardAdmin() {
  const { data, ...estado } = useAsyncData(async () => {
    const [metricas, porVencer] = await Promise.all([obtenerMetricas(), listarPorVencer()]);
    return { metricas, porVencer };
  });
  return { metricas: data?.metricas ?? null, porVencer: data?.porVencer ?? [], ...estado };
}
