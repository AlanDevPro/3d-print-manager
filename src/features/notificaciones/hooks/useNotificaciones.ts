import { useEmpresaActual } from "@/context/EmpresaContext";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import {
  eliminarNotificacion,
  eliminarTodasNotificaciones,
  fetchNotificacionesDeHoy,
  marcarNotificacionLeida,
  marcarTodasLeidas,
  suscribirNotificaciones,
} from "../services/notificacionesService";
import { Notificacion } from "../types";

const inicioDeHoy = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export function useNotificaciones() {
  const { empresaId } = useEmpresaActual();
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    if (!empresaId) {
      setNotificaciones([]);
      setCargando(false);
      return;
    }
    try {
      const data = await fetchNotificacionesDeHoy(
        empresaId,
        inicioDeHoy().toISOString(),
      );
      setNotificaciones(data);
    } catch (e) {
      console.warn("[notificaciones] error al cargar:", e);
    } finally {
      setCargando(false);
    }
  }, [empresaId]);

  // Carga inicial + tiempo real con canal único por instancia
  useEffect(() => {
    cargar();
    if (!empresaId) return;

    const unsubscribe = suscribirNotificaciones(empresaId, (nueva) => {
      if (new Date(nueva.createdAt) < inicioDeHoy()) return;

      setNotificaciones((prev) =>
        prev.some((n) => n.id === nueva.id) ? prev : [nueva, ...prev],
      );

      void Notifications.scheduleNotificationAsync({
        content: {
          title: nueva.titulo,
          body: nueva.cuerpo,
          data: nueva.data,
        },
        trigger: null,
      }).catch((err) => {
        console.warn("[notificaciones] error al programar local:", err);
      });
    });

    return unsubscribe;
  }, [empresaId, cargar]);

  // Al volver a la app, recargar
  useEffect(() => {
    const sub = AppState.addEventListener("change", (estado) => {
      if (estado === "active") cargar();
    });
    return () => sub.remove();
  }, [cargar]);

  const noLeidas = useMemo(
    () => notificaciones.filter((n) => !n.leida).length,
    [notificaciones],
  );

  const marcarLeida = useCallback(
    async (id: string) => {
      setNotificaciones((prev) =>
        prev.map((n) => (n.id === id ? { ...n, leida: true } : n)),
      );
      try {
        await marcarNotificacionLeida(id);
      } catch (e) {
        console.warn("[notificaciones] marcarLeida falló:", e);
        cargar();
      }
    },
    [cargar],
  );

  const marcarTodo = useCallback(async () => {
    if (!empresaId) return;
    setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
    try {
      await marcarTodasLeidas(empresaId);
    } catch (e) {
      console.warn("[notificaciones] marcarTodo falló:", e);
      cargar();
    }
  }, [empresaId, cargar]);

  const eliminar = useCallback(
    async (id: string) => {
      setNotificaciones((prev) => prev.filter((n) => n.id !== id));
      try {
        await eliminarNotificacion(id);
      } catch (e) {
        console.warn("[notificaciones] eliminar falló:", e);
        cargar();
      }
    },
    [cargar],
  );

  const limpiarTodo = useCallback(async () => {
    if (!empresaId) return;
    setNotificaciones([]);
    try {
      await eliminarTodasNotificaciones(empresaId);
    } catch (e) {
      console.warn("[notificaciones] limpiarTodo falló:", e);
      cargar();
    }
  }, [empresaId, cargar]);

  return {
    notificaciones,
    cargando,
    noLeidas,
    marcarLeida,
    marcarTodo,
    eliminar,
    limpiarTodo,
    recargar: cargar,
  };
}
