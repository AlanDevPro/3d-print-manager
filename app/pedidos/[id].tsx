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

  const volver = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/pedidos"); // deep link sin historial
  }, [router]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.bgPrimary }]}
      edges={["top"]}
    >
      {cargando && !pedido ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.primary} />
        </View>
      ) : !pedido ? (
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={40}
            color={theme.textSecondary}
          />
          <Text style={{ color: theme.textSecondary, marginTop: 8 }}>
            {error ?? "Pedido no encontrado"}
          </Text>
          <TouchableOpacity onPress={recargar} style={{ marginTop: 12 }}>
            <Text style={{ color: theme.primary, fontWeight: "700" }}>
              Reintentar
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header móvil dentro del ScrollView */}
          <ScreenHeader titulo="Detalle del pedido" onBackPress={volver} />

          <DetallePedidoContent
            pedido={pedido}
            theme={theme}
            onVolver={volver}
            onToggleChecklist={toggleChecklist}
            onVerificarPago={confirmarVerificacionPago}
            onLlamar={llamarCliente}
            onWhatsapp={abrirWhatsapp}
            cargandoConfirmacion={cargandoConfirmacion}
            onRecargar={recargar}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
