// src/features/pedidos/components/modals/SeccionPedidoEnImpresion.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useImpresionPedido } from "../../hooks/useImpresionPedido";
import { Pedido } from "../../types";
import { SeccionModal } from "./SeccionModal";

interface SeccionPedidoEnImpresionProps {
  theme: any;
  pedido: Pedido;
  onCambio: () => Promise<void>;
}

export function SeccionPedidoEnImpresion({
  theme,
  pedido,
  onCambio,
}: SeccionPedidoEnImpresionProps) {
  const {
    progreso,
    gramosActuales,
    horasActuales,
    imprimiendo,
    impresoraOcupadaPorOtro,
    pedidoOcupante,
    cargando,
    iniciar,
    marcarFallida,
  } = useImpresionPedido(pedido, onCambio);

  const impresion = pedido.impresion;

  if (!impresion) {
    return null;
  }

  const yaFallo = impresion.intentoActual?.resultado === "fallido";

  // Si la impresora está ocupada por otro, usamos los datos del pedido ocupante para mostrarlos en la UI
  const datosVisuales =
    impresoraOcupadaPorOtro && pedidoOcupante
      ? {
          pieza: pedidoOcupante.pieza,
          impresoraNombre: pedidoOcupante.impresoraNombre,
          filamento: pedidoOcupante.filamentoMaterial
            ? `${pedidoOcupante.filamentoMaterial} - ${pedidoOcupante.filamentoColor ?? ""}`
            : "Sin asignar",
          gramosTxt: `${pedidoOcupante.gramosActuales}g / ${pedidoOcupante.gramosTotales}g`,
          horasTxt: `${formatHoras(pedidoOcupante.horasActuales)} / ${formatHoras(pedidoOcupante.horasTotales)}`,
          progreso: pedidoOcupante.progreso,
        }
      : {
          pieza: pedido.pieza,
          impresoraNombre: impresion.impresoraNombre,
          filamento: impresion.filamentoMaterial
            ? `${impresion.filamentoMaterial} - ${impresion.filamentoColor ?? ""}`
            : "Sin asignar",
          gramosTxt: `${gramosActuales}g / ${impresion.gramosImpresion}g`,
          horasTxt: `${formatHoras(horasActuales)} / ${formatHoras(impresion.tiempoImpresionHoras)}`,
          progreso,
        };

  return (
    <SeccionModal
      titulo={
        pedido.estado === "pendiente"
          ? "Preparación de Impresión (Pago Verificado)"
          : "Pedido en impresión"
      }
      icono="print-outline"
      theme={theme}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: theme.bgSecondary, borderColor: theme.border },
        ]}
      >
        <Fila
          theme={theme}
          icono="cube-outline"
          texto={datosVisuales.pieza}
          valorDerecha={
            impresoraOcupadaPorOtro
              ? "Imprimiendo..."
              : `${impresion.unidadesPieza} und.`
          }
        />
        <Fila
          theme={theme}
          icono="print-outline"
          texto="Impresora"
          valorDerecha={datosVisuales.impresoraNombre ?? "Sin asignar"}
        />
        <Fila
          theme={theme}
          icono="color-palette-outline"
          texto="Filamento"
          valorDerecha={datosVisuales.filamento}
        />
        <Fila
          theme={theme}
          icono="scale-outline"
          texto={datosVisuales.gramosTxt}
          iconoDerecha="time-outline"
          valorDerecha={datosVisuales.horasTxt}
        />

        <View
          style={[styles.progresoTrack, { backgroundColor: theme.bgPrimary }]}
        >
          <View
            style={[
              styles.progresoFill,
              {
                width: `${Math.round(datosVisuales.progreso * 100)}%`,
                backgroundColor: impresoraOcupadaPorOtro
                  ? "#D97706"
                  : datosVisuales.progreso >= 1
                    ? "#22C55E"
                    : theme.primary,
              },
            ]}
          />
        </View>
        <Text style={[styles.progresoTexto, { color: theme.textSecondary }]}>
          {Math.round(datosVisuales.progreso * 100)}% completado
        </Text>

        {impresoraOcupadaPorOtro ? (
          <View style={styles.impresoraOcupadaBanner}>
            <Ionicons name="time-outline" size={22} color="#D97706" />
            <View style={styles.impresoraOcupadaContenido}>
              <Text style={styles.impresoraOcupadaTitulo}>
                Impresora ocupada con otro trabajo
              </Text>
              <Text style={styles.impresoraOcupadaTexto}>
                Arriba se muestran los datos en tiempo real del pedido que está
                ocupando la impresora actualmente. Podrás iniciar este pedido en
                cuanto finalice.
              </Text>
            </View>
          </View>
        ) : !imprimiendo ? (
          <TouchableOpacity
            style={[styles.accionBtn, { backgroundColor: theme.primary }]}
            activeOpacity={0.85}
            disabled={cargando}
            onPress={iniciar}
          >
            {cargando ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons
                  name="play-circle-outline"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.accionBtnText}>
                  {yaFallo ? "Imprimir nuevamente" : "Iniciar impresión"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.accionBtn, { backgroundColor: "#EF4444" }]}
            activeOpacity={0.85}
            disabled={cargando}
            onPress={marcarFallida}
          >
            {cargando ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.accionBtnText}>Impresión fallida</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </SeccionModal>
  );
}

function formatHoras(horasDecimal: number) {
  const horas = Math.floor(horasDecimal);
  const minutos = Math.round((horasDecimal - horas) * 60);
  return `${horas}h ${minutos}min`;
}

function Fila({
  theme,
  icono,
  texto,
  valorDerecha,
  iconoDerecha,
}: {
  theme: any;
  icono: keyof typeof Ionicons.glyphMap;
  texto: string;
  valorDerecha: string;
  iconoDerecha?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.fila}>
      <View style={styles.filaIzquierda}>
        <Ionicons name={icono} size={15} color={theme.textSecondary} />
        <Text
          style={[styles.filaTexto, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {texto}
        </Text>
      </View>
      <View style={styles.filaDerecha}>
        {iconoDerecha && (
          <Ionicons name={iconoDerecha} size={14} color={theme.textSecondary} />
        )}
        <Text style={[styles.filaValor, { color: theme.textSecondary }]}>
          {valorDerecha}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginTop: 4,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filaIzquierda: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  filaDerecha: { flexDirection: "row", alignItems: "center", gap: 4 },
  filaTexto: { fontSize: 13, fontWeight: "600" },
  filaValor: { fontSize: 12.5, fontWeight: "600" },
  progresoTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 4,
  },
  progresoFill: { height: "100%", borderRadius: 4 },
  progresoTexto: { fontSize: 11, fontWeight: "600", textAlign: "right" },
  accionBtn: {
    flexDirection: "row",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  accionBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  impresoraOcupadaBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  impresoraOcupadaContenido: {
    flex: 1,
    gap: 3,
  },
  impresoraOcupadaTitulo: {
    color: "#92400E",
    fontSize: 13,
    fontWeight: "700",
  },
  impresoraOcupadaTexto: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
  },
});
