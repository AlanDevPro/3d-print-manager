// src/features/pedidos/components/DetallePedidoContent.tsx
import { useEmpresaActual } from "@/context/EmpresaContext";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { fetchEmpresaContacto } from "../services/pedidosService";
import { Pedido } from "../types";
import { ClienteSeccion } from "./modal/ClienteSeccion";
import { EnvioSeccion } from "./modal/EnvioSeccion";
import { EstadoSelector } from "./modal/EstadoSelector";
import { HistorialSeccion } from "./modal/HistorialSeccion";
import { PagoSeccion } from "./modal/PagoSeccion";
import { SeccionPedidoEnImpresion } from "./modal/SeccionPedidoEnImpresion";

const MS_AUTOCIERRE_TRAS_VERIFICAR = 2200;

interface Props {
  pedido: Pedido;
  theme: any;
  onVolver: () => void;
  onToggleChecklist: (pedido: Pedido, itemId: string) => void;
  onVerificarPago: (pedido: Pedido, montoPersonalizado?: number) => void;
  onLlamar: (pedido: Pedido) => void;
  onWhatsapp: (pedido: Pedido, mensaje: string) => void;
  cargandoConfirmacion?: boolean;
  onRecargar?: () => Promise<void> | void;
}

export function DetallePedidoContent({
  pedido,
  theme,
  onVolver,
  onToggleChecklist,
  onVerificarPago,
  onLlamar,
  onWhatsapp,
  cargandoConfirmacion = false,
  onRecargar,
}: Props) {
  const verificadoAnteriorRef = useRef<boolean | undefined>(undefined);
  const { empresaId } = useEmpresaActual();
  const [contacto, setContacto] = useState<{
    ubicacionUrl: string | null;
    qrPagoUrl: string | null;
  }>({ ubicacionUrl: null, qrPagoUrl: null });

  useEffect(() => {
    if (!empresaId || !pedido?.id) return;
    fetchEmpresaContacto(empresaId)
      .then(setContacto)
      .catch(() => {});
  }, [empresaId, pedido?.id]);

  useEffect(() => {
    const actual = pedido?.pago?.verificado;
    let t: ReturnType<typeof setTimeout> | null = null;
    if (actual === true && verificadoAnteriorRef.current === false) {
      t = setTimeout(onVolver, MS_AUTOCIERRE_TRAS_VERIFICAR);
    }
    verificadoAnteriorRef.current = actual;
    return () => {
      if (t) clearTimeout(t);
    };
  }, [pedido?.pago?.verificado, onVolver]);

  const mostrarSeccionImpresion =
    pedido?.estado === "en_impresion" ||
    pedido?.estado === "en_cola" ||
    pedido?.estado === "listo" ||
    (pedido?.estado === "pendiente" && pedido?.pago?.verificado);

  return (
    <>
      <View style={styles.topRow}>
        <View style={styles.codigoBadge}>
          <Ionicons
            name="barcode-outline"
            size={14}
            color={theme?.textSecondary}
          />
          <Text style={[styles.codigo, { color: theme?.textSecondary }]}>
            {pedido?.codigo ?? "SIN CÓDIGO"}
          </Text>
        </View>
        {pedido?.cliente?.recurrente && (
          <View
            style={[
              styles.recurrente,
              { backgroundColor: (theme?.primary ?? "#000") + "1A" },
            ]}
          >
            <Ionicons name="star" size={11} color={theme?.primary} />
            <Text style={[styles.recurrenteText, { color: theme?.primary }]}>
              Cliente frecuente
            </Text>
          </View>
        )}
      </View>

      <View style={styles.piezaRow}>
        <Ionicons name="cube-outline" size={20} color={theme?.primary} />
        <Text style={[styles.pieza, { color: theme?.textPrimary }]}>
          {pedido?.pieza ?? "Pieza sin nombre"}
        </Text>
      </View>

      <View style={styles.fechaRow}>
        <Ionicons
          name="calendar-clear-outline"
          size={13}
          color={theme?.textSecondary}
        />
        <Text style={[styles.fecha, { color: theme?.textSecondary }]}>
          Entrega: {pedido?.fechaEntregaTexto ?? "Por definir"}
        </Text>
      </View>

      <EstadoSelector theme={theme} estadoActual={pedido?.estado} />

      <ClienteSeccion
        theme={theme}
        pedido={pedido}
        ubicacionLocalUrl={contacto.ubicacionUrl}
        onLlamar={() => onLlamar(pedido)}
        onWhatsapp={() =>
          onWhatsapp(
            pedido,
            `Hola ${pedido?.cliente?.nombre ?? ""}, te escribimos de JEDD3DLAB sobre tu pedido ${pedido?.codigo ?? ""}.`,
          )
        }
      />

      <PagoSeccion
        theme={theme}
        pedido={pedido}
        qrPagoUrl={contacto.qrPagoUrl}
        onVerificarPago={(monto) => onVerificarPago(pedido, monto)}
        onEntregaConfirmada={async () => {
          await onRecargar?.();
          onVolver();
        }}
        cargandoConfirmacion={cargandoConfirmacion}
      />

      {mostrarSeccionImpresion && (
        <SeccionPedidoEnImpresion
          key={pedido?.id}
          theme={theme}
          pedido={pedido}
          onCambio={async () => {
            await onRecargar?.();
          }}
        />
      )}

      <EnvioSeccion
        theme={theme}
        pedido={pedido}
        onToggleChecklist={(itemId) => onToggleChecklist(pedido, itemId)}
      />

      <HistorialSeccion theme={theme} pedido={pedido} />
    </>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  codigoBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  codigo: { fontSize: 11, fontWeight: "700", letterSpacing: 0.3 },
  recurrente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recurrenteText: { fontSize: 10, fontWeight: "800" },
  piezaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  pieza: { fontSize: 19, fontWeight: "800", flex: 1 },
  fechaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    marginBottom: 14,
  },
  fecha: { fontSize: 12.5 },
});
