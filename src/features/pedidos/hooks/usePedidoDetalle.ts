// src/features/pedidos/hooks/usePedidoDetalle.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
import { useCallback, useEffect, useRef, useState } from "react";
import { mapPedidoFromDb } from "../mappers/pedidosMapper";
import {
  fetchPedidoPorId,
  suscribirCambiosPedidos,
} from "../services/pedidosService";
import { Pedido } from "../types";

const MS_DEBOUNCE_REALTIME = 300;

export function usePedidoDetalle(id: string | undefined) {
  const { empresaId } = useEmpresaActual();

  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Evita que una respuesta lenta y obsoleta pise a una más reciente
  // (cambio de id, refrescos realtime solapados, etc.).
  const requestIdRef = useRef(0);

  const cargar = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!id) {
      setPedido(null);
      setError("Pedido no encontrado");
      setCargando(false);
      return;
    }

    try {
      setError(null);
      const row = await fetchPedidoPorId(id);
      if (requestId !== requestIdRef.current) return;

      if (!row) {
        setPedido(null);
        setError("Pedido no encontrado");
        return;
      }

      // PedidoRow (BD) -> Pedido (UI), igual que en la lista.
      setPedido(mapPedidoFromDb(row));
    } catch (e: any) {
      if (requestId !== requestIdRef.current) return;
      console.error("Error cargando detalle del pedido:", e);
      setError(e?.message ?? "No se pudo cargar el pedido");
    } finally {
      if (requestId === requestIdRef.current) setCargando(false);
    }
  }, [id]);

  // Carga inicial (y al cambiar de pedido).
  useEffect(() => {
    setPedido(null);
    setCargando(true);
    cargar();
  }, [cargar]);

  // Refresco en tiempo real: cambios de pago, checklist, impresión, etc.
  // se reflejan sin salir de la pantalla. Se agrupan ráfagas de eventos.
  useEffect(() => {
    if (!empresaId || !id) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const refrescar = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        cargar();
      }, MS_DEBOUNCE_REALTIME);
    };

    const unsubscribe = suscribirCambiosPedidos(
      empresaId,
      refrescar,
      `detalle-${id}`,
    );

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [empresaId, id, cargar]);

  // Misma firma que usePedidos: (id, cambios)
  const actualizarPedidoLocal = useCallback(
    (pedidoId: string, cambios: Partial<Pedido>) => {
      setPedido((prev) =>
        prev && prev.id === pedidoId ? { ...prev, ...cambios } : prev,
      );
    },
    [],
  );

  return { pedido, cargando, error, recargar: cargar, actualizarPedidoLocal };
}
