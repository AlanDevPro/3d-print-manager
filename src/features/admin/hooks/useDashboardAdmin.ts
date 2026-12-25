//src/features/admin/hooks/useDashboardAdmin.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  listarPorVencer,
  obtenerMetricas,
} from "../services/dashboardAdminService";

export function useDashboardAdmin() {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, ...estado } = useAsyncData(
    async () => {
      const [metricas, porVencer] = await Promise.all([
        obtenerMetricas(),
        listarPorVencer(),
      ]);
      return { metricas, porVencer };
    },
    [session?.user?.id, esAdmin],
    {
      enabled: habilitado,
      label: "admin-dashboard",
    },
  );

  return {
    metricas: data?.metricas ?? null,
    porVencer: data?.porVencer ?? [],
    ...estado,
  };
}
