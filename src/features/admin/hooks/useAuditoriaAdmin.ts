// src/features/admin/hooks/useAuditoriaAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarAuditoria } from "../services/auditoriaAdminService";

export function useAuditoriaAdmin() {
  const { data, ...estado } = useAsyncData(() => listarAuditoria(100));
  return { eventos: data ?? [], ...estado };
}
