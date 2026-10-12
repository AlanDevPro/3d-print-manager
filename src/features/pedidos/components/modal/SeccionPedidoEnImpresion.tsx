// src/features/pedidos/components/modal/SeccionPedidoEnImpresion.tsx
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pedido, PiezaImpresion } from "../../types";
import { PiezaImpresionCard } from "./PiezaImpresionCard";
import { SeccionModal } from "./SeccionModal";

interface SeccionPedidoEnImpresionProps {
  theme: any;
  pedido: Pedido;
  onCambio: () => Promise<void>;
}

/** Abre por defecto la pieza que se está imprimiendo, o la primera. */
function piezaPorDefecto(piezas: PiezaImpresion[]): string | null {
  return (
    (piezas.find((p) => p.estado === "imprimiendo") ?? piezas[0])?.itemId ??
    null
  );
}

function tituloSeccion(estado: Pedido["estado"]): string {
  if (estado === "listo") return "Piezas del pedido (listas para entrega)";
  if (estado === "en_impresion") return "Pedido en impresión";
  return "Preparación de impresión";
}

export function SeccionPedidoEnImpresion({
  theme,
  pedido,
  onCambio,
}: SeccionPedidoEnImpresionProps) {
  const piezas = pedido.impresion?.piezas ?? [];
  const pedidoListo = pedido.estado === "listo";

  // Mientras el pedido no está listo, las piezas terminadas salen de la lista
  // (cuentan en el resumen). Con el pedido en "listo" se muestran todas.
  const piezasVisibles = useMemo(
    () => (pedidoListo ? piezas : piezas.filter((p) => p.estado !== "lista")),
    [piezas, pedidoListo],
  );

  const totalListas = piezas.filter((p) => p.estado === "lista").length;

  // Acordeón: una sola pieza abierta a la vez
  const [abiertaId, setAbiertaId] = useState<string | null>(() =>
    piezaPorDefecto(piezasVisibles),
  );

  // Si la pieza abierta desaparece (terminó) o cambia el pedido, se reubica
  useEffect(() => {
    if (abiertaId && !piezasVisibles.some((p) => p.itemId === abiertaId)) {
      setAbiertaId(piezaPorDefecto(piezasVisibles));
    }
  }, [piezasVisibles, abiertaId]);

  if (piezas.length === 0) return null;

  const porcentajeListas = Math.round((totalListas / piezas.length) * 100);

  return (
    <SeccionModal
      titulo={tituloSeccion(pedido.estado)}
      icono={pedidoListo ? "checkmark-done-outline" : "print-outline"}
      theme={theme}
    >
      {/* Resumen del pedido */}
      <View style={styles.resumen}>
        <View style={styles.resumenFila}>
          <Text style={[styles.resumenTexto, { color: theme.textPrimary }]}>
            {totalListas} de {piezas.length}{" "}
            {piezas.length === 1 ? "pieza lista" : "piezas listas"}
          </Text>
          <Text style={[styles.resumenPct, { color: theme.textSecondary }]}>
            {porcentajeListas}%
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.bgSecondary }]}>
          <View
            style={[
              styles.fill,
              { width: `${porcentajeListas}%`, backgroundColor: "#22C55E" },
            ]}
          />
        </View>
      </View>

      {piezasVisibles.length === 0 ? (
        <Text style={[styles.vacio, { color: theme.textSecondary }]}>
          Todas las piezas fueron impresas correctamente.
        </Text>
      ) : (
        <View style={styles.lista}>
          {piezasVisibles.map((pieza) => (
            <PiezaImpresionCard
              key={pieza.itemId}
              theme={theme}
              pedido={pedido}
              pieza={pieza}
              abierta={abiertaId === pieza.itemId}
              onToggle={() =>
                setAbiertaId((actual) =>
                  actual === pieza.itemId ? null : pieza.itemId,
                )
              }
              onCambio={onCambio}
            />
          ))}
        </View>
      )}
    </SeccionModal>
  );
}

const styles = StyleSheet.create({
  resumen: { gap: 6, marginTop: 4, marginBottom: 10 },
  resumenFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resumenTexto: { fontSize: 13, fontWeight: "700" },
  resumenPct: { fontSize: 12, fontWeight: "600" },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  lista: { gap: 10 },
  vacio: { fontSize: 12.5, fontWeight: "600", paddingVertical: 8 },
});
