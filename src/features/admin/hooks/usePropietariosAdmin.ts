import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useMemo } from "react";
import {
  listarPropietarios,
  setUsuarioActivo,
} from "../services/propietariosAdminService";
import { useAdminAccion } from "./useAdminAccion";

export function usePropietariosAdmin(busqueda: string) {
  const { session, profile, initialized } = useAuth();
  const esAdmin = profile?.rol === "admin";
  const habilitado = initialized && Boolean(session) && esAdmin;

  const { data, reload, reloadSilent, ...estado } = useAsyncData(
    listarPropietarios,
    [session?.user?.id, esAdmin],
    {
      enabled: habilitado,
      label: "admin-propietarios",
    },
  );

  const { busyId, ejecutar } = useAdminAccion(reloadSilent);

  const propietarios = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = data ?? [];
    return q
      ? lista.filter((p) =>
          [p.nombre, p.email, p.telefono].some((v) =>
            v?.toLowerCase().includes(q),
          ),
        )
      : lista;
  }, [data, busqueda]);

  return {
    propietarios,
    busyId,
    reload,
    setActivo: (id: string, activo: boolean, motivo?: string) =>
      ejecutar(id, () => setUsuarioActivo(id, activo, motivo)),
    ...estado,
  };
}
