//src/feactures/notificaciones/hooks/useNotificaciones.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
//import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchNotificaciones,
  marcarNotificacionLeida,
  marcarTodasLeidas,
  suscribirNotificaciones,
} from "../services/notificacionesService";
import { Notificacion } from "../types";

export function useNotificaciones() {
  const { empresaId } = useEmpresaActual();
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    if (!empresaId) {
      setCargando(false);
      return;
    }
    try {
      const data = await fetchNotificaciones(empresaId);
      setNotificaciones(data);
    } finally {
      setCargando(false);
    }
  }, [empresaId]);

  useEffect(() => {
    cargar();
    if (!empresaId) return;

    const unsubscribe = suscribirNotificaciones(empresaId, (nueva) => {
      setNotificaciones((prev) => [nueva, ...prev]);

      // Si la app está en primer plano, mostramos también un banner local
      Notifications.scheduleNotificationAsync({
        content: { title: nueva.titulo, body: nueva.cuerpo, data: nueva.data },
        trigger: null,
      });
    });

    return unsubscribe;
  }, [empresaId, cargar]);

  const noLeidas = useMemo(
    () => notificaciones.filter((n) => !n.leida).length,
    [notificaciones],
  );

  const marcarLeida = useCallback(async (id: string) => {
    setNotificaciones((prev) =>
      prev.map((n) => (n.id === id ? { ...n, leida: true } : n)),
    );
    await marcarNotificacionLeida(id);
  }, []);

  const marcarTodo = useCallback(async () => {
    if (!empresaId) return;
    setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
    await marcarTodasLeidas(empresaId);
  }, [empresaId]);

  return {
    notificaciones,
    cargando,
    noLeidas,
    marcarLeida,
    marcarTodo,
    recargar: cargar,
  };
}
