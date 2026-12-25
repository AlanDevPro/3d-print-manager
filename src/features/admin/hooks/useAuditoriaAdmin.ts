//src/features/admin/hooks/useAuditoriaAdmin.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarAuditoria } from "../services/auditoriaAdminService";

export function useAuditoriaAdmin(limite = 100) {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, ...estado } = useAsyncData(
    () => listarAuditoria(limite),
    [session?.user?.id, esAdmin, limite],
    {
      enabled: habilitado,
      label: "admin-auditoria",
    },
  );

  return { eventos: data ?? [], ...estado };
}
