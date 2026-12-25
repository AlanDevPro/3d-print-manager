import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useMemo } from "react";
import { listarEmpresas } from "../services/empresasAdminService";
import type { EstadoSuscripcion } from "../types";

export function useEmpresasAdmin(
  filtro: EstadoSuscripcion | "todas",
  busqueda: string,
) {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, ...estado } = useAsyncData(
    () => listarEmpresas(filtro),
    [session?.user?.id, esAdmin, filtro],
    {
      enabled: habilitado,
      label: "admin-empresas",
    },
  );

  const empresas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = data ?? [];
    if (!q) return lista;
    return lista.filter((e) =>
      [e.nombre, e.propietarioNombre, e.propietarioEmail, e.nit, e.ciudad].some(
        (v) => v?.toLowerCase().includes(q),
      ),
    );
  }, [data, busqueda]);

  return { empresas, total: data?.length ?? 0, ...estado };
}
