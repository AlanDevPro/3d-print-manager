// app/pedidos/[id].tsx
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import {
  DetallePedidoContent,
  usePedidoActions,
  usePedidoDetalle,
} from "@/features/pedidos";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PedidoDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();

  const { pedido, cargando, error, recargar, actualizarPedidoLocal } =
    usePedidoDetalle(id);

  const {
    confirmarVerificacionPago,
    toggleChecklist,
    abrirWhatsapp,
    llamarCliente,
    cargandoConfirmacion,
  } = usePedidoActions(actualizarPedidoLocal, recargar);

  const volverAPedidos = useCallback(() => {
    router.navigate("/(tabs)/pedidos");
  }, [router]);

  const etiquetaPedido = pedido?.codigo
    ? `#${pedido.codigo}`
    : pedido?.estado
      ? String(pedido.estado).replace(/_/g, " ")
      : undefined;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.bgPrimary }]}
      edges={["top"]}
    >
      {cargando && !pedido ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.cargandoTexto, { color: theme.textSecondary }]}>
            Cargando detalle del pedido...
          </Text>
        </View>
      ) : !pedido ? (
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={theme.textSecondary}
          />
          <Text style={[styles.errorTexto, { color: theme.textSecondary }]}>
            {error ?? "Pedido no encontrado"}
          </Text>
          <View style={styles.accionesVacio}>
            <TouchableOpacity
              onPress={recargar}
              style={[
                styles.btnSecundario,
                {
                  borderColor: theme.border,
                  backgroundColor: theme.bgSurface,
                },
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={16}
                color={theme.textPrimary}
              />
              <Text
                style={[
                  styles.btnSecundarioTexto,
                  { color: theme.textPrimary },
                ]}
              >
                Reintentar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={volverAPedidos}
              style={[styles.btnPrimario, { backgroundColor: theme.primary }]}
            >
              <Ionicons name="arrow-back-outline" size={16} color="#FFFFFF" />
              <Text style={styles.btnPrimarioTexto}>Ir a pedidos</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerWrapper}>
            <ScreenHeader
              theme={theme}
              icono="cube-outline"
              titulo="Detalle del pedido"
              subtitulo="Gestión de estado, pago y seguimiento"
              etiqueta={etiquetaPedido}
              onBack={volverAPedidos}
              acciones={
                <Pressable
                  onPress={recargar}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Actualizar pedido"
                  style={({ pressed }) => [
                    styles.actionIconBtn,
                    {
                      backgroundColor: theme.bgSurface,
                      borderColor: theme.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={19}
                    color={theme.textPrimary}
                  />
                </Pressable>
              }
            />
          </View>

          <View style={styles.contenidoWrapper}>
            <DetallePedidoContent
              pedido={pedido}
              theme={theme}
              onVolver={volverAPedidos}
              onToggleChecklist={toggleChecklist}
              onVerificarPago={confirmarVerificacionPago}
              onLlamar={llamarCliente}
              onWhatsapp={abrirWhatsapp}
              cargandoConfirmacion={cargandoConfirmacion}
              onRecargar={recargar}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    paddingTop: 12,
    paddingLeft: 18,
    paddingRight: 24,
    paddingBottom: 36,
  },
  headerWrapper: {
    marginBottom: 18,
  },
  contenidoWrapper: {
    gap: 14,
  },
  actionIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 10,
  },
  cargandoTexto: {
    fontSize: 13,
    fontWeight: "500",
  },
  errorTexto: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
  },
  accionesVacio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  btnSecundario: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  btnSecundarioTexto: {
    fontSize: 13,
    fontWeight: "700",
  },
  btnPrimario: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnPrimarioTexto: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
