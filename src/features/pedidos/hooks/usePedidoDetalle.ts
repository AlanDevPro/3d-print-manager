// src/features/pedidos/hooks/usePedidoDetalle.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mapPedidoFromDb } from "../mappers/pedidosMapper";
import {
  fetchPedidoPorId,
  suscribirCambiosPedidos,
} from "../services/pedidosService";
import { Pedido } from "../types";

const MS_DEBOUNCE_REALTIME = 300;

export function usePedidoDetalle(id: string | undefined) {
  const { empresaId, rol, cargando: cargandoEmpresa } = useEmpresaActual();

  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const puedeGestionarPedidos = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

  const cargar = useCallback(async () => {
    if (cargandoEmpresa) return;

    const requestId = ++requestIdRef.current;

    if (!id) {
      setPedido(null);
      setError("Pedido no encontrado");
      setCargando(false);
      return;
    }

    try {
      setError(null);
      const row = await fetchPedidoPorId(id, empresaId);
      if (requestId !== requestIdRef.current) return;

      if (!row) {
        setPedido(null);
        setError("Pedido no encontrado");
        return;
      }

      setPedido(mapPedidoFromDb(row));
    } catch (e: any) {
      if (requestId !== requestIdRef.current) return;
      console.error("Error cargando detalle del pedido:", e);
      setError(e?.message ?? "No se pudo cargar el pedido");
    } finally {
      if (requestId === requestIdRef.current) setCargando(false);
    }
  }, [id, empresaId, cargandoEmpresa]);

  useEffect(() => {
    if (cargandoEmpresa) return;
    setPedido(null);
    setCargando(true);
    cargar();
  }, [cargar, cargandoEmpresa]);

  useEffect(() => {
    if (cargandoEmpresa || !empresaId || !id) return;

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
  }, [empresaId, cargandoEmpresa, id, cargar]);

  const actualizarPedidoLocal = useCallback(
    (pedidoId: string, cambios: Partial<Pedido>) => {
      setPedido((prev) =>
        prev && prev.id === pedidoId ? { ...prev, ...cambios } : prev,
      );
    },
    [],
  );

  return {
    empresaId,
    rol,
    puedeGestionarPedidos,
    pedido,
    cargando: cargando || cargandoEmpresa,
    error,
    recargar: cargar,
    actualizarPedidoLocal,
  };
}
