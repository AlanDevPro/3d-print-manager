import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  extenderSuscripcion,
  listarMiembrosEmpresa,
  obtenerEmpresa,
  reactivarEmpresa,
  suspenderEmpresa,
} from "../services/empresasAdminService";
import { setUsuarioActivo } from "../services/propietariosAdminService";
import {
  listarPagos,
  registrarPago,
} from "../services/suscripcionesAdminService";
import type { RegistrarPagoInput } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useEmpresaAdminDetalle(empresaId: string) {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const empresaIdLimpio = empresaId?.trim() ?? "";
  const habilitado =
    initialized && Boolean(session) && esAdmin && Boolean(empresaIdLimpio);

  const { data, reload, reloadSilent, ...estado } = useAsyncData(
    async () => {
      const [empresa, miembros, pagos] = await Promise.all([
        obtenerEmpresa(empresaIdLimpio),
        listarMiembrosEmpresa(empresaIdLimpio),
        listarPagos("todos", empresaIdLimpio, 20),
      ]);
      return { empresa, miembros, pagos };
    },
    [session?.user?.id, esAdmin, empresaIdLimpio],
    {
      enabled: habilitado,
      label: "admin-empresa-detalle",
    },
  );

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  return {
    empresa: data?.empresa ?? null,
    miembros: data?.miembros ?? [],
    pagos: data?.pagos ?? [],
    busyId,
    reload,
    suspender: (motivo?: string) =>
      ejecutar("suspender", () => suspenderEmpresa(empresaIdLimpio, motivo)),
    reactivar: () =>
      ejecutar("reactivar", () => reactivarEmpresa(empresaIdLimpio)),
    extender: (dias: number, motivo?: string) =>
      ejecutar("extender", () =>
        extenderSuscripcion(empresaIdLimpio, dias, motivo),
      ),
    cobrar: (input: Omit<RegistrarPagoInput, "empresaId">) =>
      ejecutar("cobrar", () =>
        registrarPago({ ...input, empresaId: empresaIdLimpio }),
      ),
    bloquearUsuario: (userId: string, activo: boolean, motivo?: string) =>
      ejecutar(userId, () => setUsuarioActivo(userId, activo, motivo)),
    ...estado,
  };
}
