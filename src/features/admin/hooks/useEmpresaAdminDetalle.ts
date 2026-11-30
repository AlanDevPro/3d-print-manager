// src/features/admin/hooks/useEmpresaAdminDetalle.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  extenderSuscripcion, listarMiembrosEmpresa, obtenerEmpresa, reactivarEmpresa, suspenderEmpresa,
} from "../services/empresasAdminService";
import { listarPagos, registrarPago } from "../services/suscripcionesAdminService";
import { setUsuarioActivo } from "../services/propietariosAdminService";
import type { RegistrarPagoInput } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useEmpresaAdminDetalle(empresaId: string) {
  const { data, reload, reloadSilent, ...estado } = useAsyncData(async () => {
    const [empresa, miembros, pagos] = await Promise.all([
      obtenerEmpresa(empresaId),
      listarMiembrosEmpresa(empresaId),
      listarPagos("todos", empresaId, 20),
    ]);
    return { empresa, miembros, pagos };
  }, [empresaId]);

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    empresa: data?.empresa ?? null,
    miembros: data?.miembros ?? [],
    pagos: data?.pagos ?? [],
    busyId,
    reload,
    suspender: (motivo?: string) => ejecutar("suspender", () => suspenderEmpresa(empresaId, motivo)),
    reactivar: () => ejecutar("reactivar", () => reactivarEmpresa(empresaId)),
    extender: (dias: number, motivo?: string) => ejecutar("extender", () => extenderSuscripcion(empresaId, dias, motivo)),
    cobrar: (input: Omit<RegistrarPagoInput, "empresaId">) => ejecutar("cobrar", () => registrarPago({ ...input, empresaId })),
    bloquearUsuario: (userId: string, activo: boolean, motivo?: string) =>
      ejecutar(userId, () => setUsuarioActivo(userId, activo, motivo)),
    ...estado,
  };
}
