// src/features/pedidos/hooks/usePedidoActions.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import * as Linking from "expo-linking";
import { useCallback, useMemo, useState } from "react";
import { Alert } from "react-native";
import { estadoConfig } from "../constants";
import {
  actualizarEstadoPedido,
  marcarPedidoComoPagado,
  metodoRequiereComprobante,
  toggleChecklistItem as toggleChecklistItemService,
  verificarPagoPedido as verificarPagoPedidoService,
} from "../services/pedidosService";
import { EstadoPago, EstadoPedido, MetodoPago, Pedido } from "../types";

export function usePedidoActions(
  actualizarPedidoLocal: (id: string, cambios: Partial<Pedido>) => void,
  recargar: () => Promise<void>,
  onPagoVerificado?: (pedido: Pedido) => void,
) {
  const { empresaId, rol } = useEmpresaActual();
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [cargandoConfirmacion, setCargandoConfirmacion] = useState(false);

  const puedeGestionarPedidos = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

  const exigirPermisoStaff = useCallback(
    (accion: string, mostrarAlerta = true): boolean => {
      if (!empresaId) {
        const msg = `No hay una empresa activa para ${accion}.`;
        setErrorAccion(msg);
        if (mostrarAlerta) Alert.alert("Sin empresa activa", msg);
        return false;
      }
      if (!esRolStaffEmpresa(rol)) {
        const msg = `Solo propietarios y empleados activos de la empresa pueden ${accion}.`;
        setErrorAccion(msg);
        if (mostrarAlerta) Alert.alert("Acceso restringido", msg);
        return false;
      }
      return true;
    },
    [empresaId, rol],
  );

  const cambiarEstado = useCallback(
    async (pedido: Pedido, nuevoEstado: EstadoPedido) => {
      if (!exigirPermisoStaff("cambiar el estado del pedido")) return;

      const estadoAnterior = pedido.estado;
      actualizarPedidoLocal(pedido.id, { estado: nuevoEstado });
      try {
        setErrorAccion(null);
        await actualizarEstadoPedido(pedido.id, nuevoEstado);
        await recargar();
      } catch (e: any) {
        actualizarPedidoLocal(pedido.id, { estado: estadoAnterior });
        setErrorAccion(
          e.message?.includes("anticipo")
            ? e.message
            : "No se pudo cambiar el estado del pedido.",
        );
      }
    },
    [exigirPermisoStaff, actualizarPedidoLocal, recargar],
  );

  const marcarComoPagado = useCallback(
    async (pedido: Pedido, metodo: MetodoPago = "efectivo") => {
      if (!exigirPermisoStaff("registrar pagos")) return;

      const saldo = pedido.pago.total - pedido.pago.montoCobrado;
      if (saldo <= 0) return;
      actualizarPedidoLocal(pedido.id, {
        pago: {
          ...pedido.pago,
          estado: "pagado",
          montoCobrado: pedido.pago.total,
        },
      });
      try {
        setErrorAccion(null);
        await marcarPedidoComoPagado(pedido.id, saldo, metodo);
        await recargar();
      } catch (e: any) {
        actualizarPedidoLocal(pedido.id, { pago: pedido.pago });
        setErrorAccion("No se pudo registrar el pago.");
      }
    },
    [exigirPermisoStaff, actualizarPedidoLocal, recargar],
  );

  const confirmarVerificacionPago = useCallback(
    async (pedido: Pedido, montoPersonalizado?: number) => {
      if (!exigirPermisoStaff("verificar pagos")) return;
      if (pedido.pago.verificado) return;

      if (
        metodoRequiereComprobante(pedido.pago.metodo) &&
        !pedido.pago.comprobanteUrl
      ) {
        const msg =
          "No se puede verificar este pago: todavía no existe un comprobante subido por el cliente.";
        setErrorAccion(msg);
        Alert.alert("Falta comprobante", msg);
        return;
      }

      if (
        montoPersonalizado !== undefined &&
        (isNaN(montoPersonalizado) || montoPersonalizado <= 0)
      ) {
        const msg = "Ingrese un monto válido mayor a 0.";
        setErrorAccion(msg);
        Alert.alert("Error", msg);
        return;
      }

      const estadoAnterior = pedido.estado;
      const pagoAnterior = pedido.pago;
      const checklistAnterior = pedido.envio.checklist;
      const comprobanteUrlAEliminar = pedido.pago.comprobanteUrl;

      const esPagoTotal = pedido.pago.tipo === "pago_final";
      const montoOptimista =
        montoPersonalizado ??
        (esPagoTotal
          ? pedido.pago.total
          : Math.round(
              pedido.pago.total * (pedido.pago.anticipoPorcentaje / 100) * 100,
            ) / 100);

      const estadoPagoOptimista: EstadoPago = esPagoTotal
        ? "pagado"
        : "anticipo";
      const nuevoEstado: EstadoPedido = "en_impresion";

      actualizarPedidoLocal(pedido.id, {
        estado: nuevoEstado,
        pago: {
          ...pedido.pago,
          verificado: true,
          estado: estadoPagoOptimista,
          montoCobrado: montoOptimista,
          comprobanteUrl: null,
        },
        envio: {
          ...pedido.envio,
          checklist: checklistAnterior.map((item, index) =>
            index === 0 ? { ...item, hecho: true } : item,
          ),
        },
      });

      try {
        setCargandoConfirmacion(true);
        setErrorAccion(null);

        const resultado = await verificarPagoPedidoService(
          pedido.id,
          pedido.pago.metodo,
          comprobanteUrlAEliminar,
          montoPersonalizado,
        );

        await recargar();

        const { comprobante } = resultado;

        if (
          comprobante.intentoEliminacion &&
          !(comprobante.eliminadoDeStorage && comprobante.eliminadoDeBD)
        ) {
          const detalle = [comprobante.errorStorage, comprobante.errorBD]
            .filter(Boolean)
            .join(" / ");

          console.warn(
            `[confirmarVerificacionPago] Comprobante no eliminado para pedido ${pedido.id}:`,
            detalle,
          );

          Alert.alert(
            "Pago verificado (revisar comprobante)",
            `El pago fue verificado y el pedido pasó a producción, pero no se pudo eliminar el comprobante automáticamente. Bórralo manualmente en Supabase.\n\nDetalle técnico: ${
              detalle || "desconocido"
            }`,
          );
        }

        onPagoVerificado?.({ ...pedido, estado: nuevoEstado });
      } catch (e: any) {
        actualizarPedidoLocal(pedido.id, {
          estado: estadoAnterior,
          pago: pagoAnterior,
          envio: { ...pedido.envio, checklist: checklistAnterior },
        });
        const msg = e.message || "No se pudo verificar el pago.";
        setErrorAccion(msg);
        Alert.alert("Error", msg);
      } finally {
        setCargandoConfirmacion(false);
      }
    },
    [exigirPermisoStaff, actualizarPedidoLocal, recargar, onPagoVerificado],
  );

  const toggleChecklist = useCallback(
    async (pedido: Pedido, itemId: string) => {
      if (!exigirPermisoStaff("actualizar el checklist")) return;

      const checklistAnterior = pedido.envio.checklist;
      const item = checklistAnterior.find((c) => c.id === itemId);
      if (!item) return;

      const nuevoChecklist = checklistAnterior.map((c) =>
        c.id === itemId ? { ...c, hecho: !c.hecho } : c,
      );
      actualizarPedidoLocal(pedido.id, {
        envio: { ...pedido.envio, checklist: nuevoChecklist },
      });

      try {
        setErrorAccion(null);
        await toggleChecklistItemService(itemId, item.hecho);
      } catch (e: any) {
        actualizarPedidoLocal(pedido.id, {
          envio: { ...pedido.envio, checklist: checklistAnterior },
        });
        setErrorAccion("No se pudo actualizar el checklist.");
      }
    },
    [exigirPermisoStaff, actualizarPedidoLocal],
  );

  const abrirWhatsapp = useCallback((pedido: Pedido, mensaje: string) => {
    const numero = pedido.cliente.telefono.replace(/[^\d+]/g, "");
    Linking.openURL(
      `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
    );
  }, []);

  const llamarCliente = useCallback((pedido: Pedido) => {
    Linking.openURL(`tel:${pedido.cliente.telefono}`);
  }, []);

  return {
    puedeGestionarPedidos,
    errorAccion,
    cargandoConfirmacion,
    cambiarEstado,
    marcarComoPagado,
    confirmarVerificacionPago,
    toggleChecklist,
    abrirWhatsapp,
    llamarCliente,
    estadoConfig,
  };
}
