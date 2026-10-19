import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { ThemeContext } from "@/context/ThemeContext";
import { useNotificaciones } from "@/features/notificaciones/hooks/useNotificaciones";
import {
  Notificacion,
  TipoNotificacion,
} from "@/features/notificaciones/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useContext, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  UIManager,
  View,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";

// Habilita LayoutAnimation en Android (arquitectura antigua)
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** false = tocar marca como leída | true = tocar elimina la notificación */
const ELIMINAR_AL_ABRIR = false;

const ACTION_WIDTH = 72;

const COLOR_OK = "#16A34A";
const COLOR_ERROR = "#DC2626";
const COLOR_INFO = "#2563EB";

type IconName = keyof typeof Ionicons.glyphMap;

const TIPO_CONFIG: Record<
  TipoNotificacion,
  { icono: IconName; color: string }
> = {
  comprobante_subido: { icono: "receipt-outline", color: COLOR_INFO },
  pago_verificado: { icono: "shield-checkmark-outline", color: COLOR_OK },
  ingreso_anticipo: { icono: "cash-outline", color: COLOR_OK },
  ingreso_pago_final: { icono: "wallet-outline", color: COLOR_OK },
  egreso_perdida_material: {
    icono: "trending-down-outline",
    color: COLOR_ERROR,
  },
  impresion_completada: { icono: "print-outline", color: COLOR_OK },
  impresion_fallida: { icono: "close-circle-outline", color: COLOR_ERROR },
  pedido_listo: { icono: "cube-outline", color: COLOR_INFO },
  pedido_entregado: { icono: "checkmark-done-circle-outline", color: COLOR_OK },
};

const DEFAULT_CONFIG = {
  icono: "notifications-outline" as IconName,
  color: COLOR_INFO,
};

function tiempoRelativo(iso: string) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "Ahora";
  if (min < 60) return `hace ${min} min`;
  return `hace ${Math.floor(min / 60)} h`;
}

function fechaHoyLarga() {
  const f = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return f.charAt(0).toUpperCase() + f.slice(1);
}

/** Animación de salida de la fila: el resto de la lista sube suavemente */
const animarSalida = () =>
  LayoutAnimation.configureNext({
    duration: 220,
    update: { type: LayoutAnimation.Types.easeInEaseOut },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });

/** Solo el ícono de basurero: acompaña al borde de la tarjeta mientras se desliza */
function IconoEliminar({
  dragX,
}: {
  dragX: Animated.AnimatedInterpolation<number>;
}) {
  const translateX = dragX.interpolate({
    inputRange: [0, ACTION_WIDTH],
    outputRange: [-ACTION_WIDTH, 0],
    extrapolateLeft: "clamp", // más allá de ACTION_WIDTH sigue a la tarjeta
  });
  const opacity = dragX.interpolate({
    inputRange: [0, ACTION_WIDTH * 0.4, ACTION_WIDTH],
    outputRange: [0, 0.7, 1],
    extrapolate: "clamp",
  });
  const scale = dragX.interpolate({
    inputRange: [0, ACTION_WIDTH],
    outputRange: [0.5, 1],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      style={[
        styles.iconoEliminar,
        { opacity, transform: [{ translateX }, { scale }] },
      ]}
    >
      <Ionicons name="trash-outline" size={26} color={COLOR_ERROR} />
    </Animated.View>
  );
}

type ItemProps = {
  item: Notificacion;
  theme: any;
  onPress: (n: Notificacion) => void;
  onDelete: (id: string) => void;
};

function NotificacionItem({ item, theme, onPress, onDelete }: ItemProps) {
  const cfg = TIPO_CONFIG[item.tipo] ?? DEFAULT_CONFIG;
  const eliminando = useRef(false);

  const handleLeftOpen = () => {
    if (eliminando.current) return; // evita doble disparo
    eliminando.current = true;
    onDelete(item.id);
  };

  return (
    <Swipeable
      overshootLeft={false}
      friction={1.5}
      leftThreshold={ACTION_WIDTH * 0.6}
      renderLeftActions={(_progress, dragX) => <IconoEliminar dragX={dragX} />}
      // Se dispara solo cuando se abre el panel izquierdo (deslizar a la derecha)
      onSwipeableLeftOpen={handleLeftOpen}
    >
      <Pressable
        onPress={() => onPress(item)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: item.leida
              ? theme.bgSecondary
              : theme.primary + "08",
            borderColor: item.leida ? theme.border : cfg.color + "40",
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        {!item.leida && (
          <View
            style={[styles.leftIndicator, { backgroundColor: cfg.color }]}
          />
        )}

        <View style={styles.cardContentWrapper}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: cfg.color + (item.leida ? "12" : "22") },
            ]}
          >
            <Ionicons
              name={cfg.icono}
              size={20}
              color={item.leida ? theme.textMuted : cfg.color}
            />
          </View>

          <View style={styles.textContent}>
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.cardTitle,
                  {
                    color: theme.textPrimary,
                    fontWeight: item.leida ? "600" : "700",
                  },
                ]}
                numberOfLines={1}
              >
                {item.titulo}
              </Text>
              <Text style={[styles.dateText, { color: theme.textMuted }]}>
                {tiempoRelativo(item.createdAt)}
              </Text>
            </View>

            <Text
              style={[
                styles.cardBody,
                { color: item.leida ? theme.textSecondary : theme.textPrimary },
              ]}
              numberOfLines={2}
            >
              {item.cuerpo}
            </Text>
          </View>
        </View>
      </Pressable>
    </Swipeable>
  );
}

export default function NotificacionesScreen() {
  const router = useRouter();
  const { theme } = useContext(ThemeContext);
  const [refrescando, setRefrescando] = useState(false);

  const {
    notificaciones,
    cargando,
    noLeidas,
    marcarLeida,
    marcarTodo,
    eliminar,
    limpiarTodo,
    recargar,
  } = useNotificaciones();

  const subtitle = noLeidas > 0 ? `${noLeidas} sin leer · hoy` : "Todas al día";

  const handlePressItem = (item: Notificacion) => {
    if (ELIMINAR_AL_ABRIR) {
      animarSalida();
      eliminar(item.id);
    } else if (!item.leida) {
      marcarLeida(item.id);
    }

    const pedidoId = item.pedidoId ?? item.data?.pedidoId;
    if (pedidoId) {
      router.push(`/pedidos/${pedidoId}` as any);
    }
  };

  const handleDelete = (id: string) => {
    animarSalida();
    eliminar(id);
  };

  const confirmarLimpiar = () => {
    Alert.alert(
      "Limpiar notificaciones",
      "Se eliminarán todas las notificaciones. ¿Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar todas",
          style: "destructive",
          onPress: () => {
            animarSalida();
            limpiarTodo();
          },
        },
      ],
    );
  };

  const onRefresh = async () => {
    setRefrescando(true);
    await recargar();
    setRefrescando(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bgPrimary }]}>
      <ScreenHeader
        titulo="Notificaciones"
        subtitulo={subtitle}
        safeArea={true}
        rightAction={
          notificaciones.length > 0 ? (
            <View style={styles.headerActions}>
              {noLeidas > 0 && (
                <Pressable
                  onPress={marcarTodo}
                  style={[
                    styles.headerActionBtn,
                    { backgroundColor: theme.primary + "15" },
                  ]}
                  hitSlop={8}
                >
                  <Ionicons
                    name="checkmark-done-outline"
                    size={16}
                    color={theme.primary}
                  />
                  <Text
                    style={[styles.headerActionText, { color: theme.primary }]}
                  >
                    Leer todas
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={confirmarLimpiar}
                style={[
                  styles.headerActionBtn,
                  { backgroundColor: COLOR_ERROR + "15" },
                ]}
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={16} color={COLOR_ERROR} />
              </Pressable>
            </View>
          ) : null
        }
      />

      {cargando ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textMuted }]}>
            Cargando notificaciones...
          </Text>
        </View>
      ) : (
        <FlatList
          data={notificaciones}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContainer,
            notificaciones.length === 0 && { flexGrow: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={onRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListHeaderComponent={
            notificaciones.length > 0 ? (
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionTitle, { color: theme.textPrimary }]}
                >
                  Hoy · {fechaHoyLarga()}
                </Text>
                <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
                  Desliza a la derecha para eliminar
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <View
                style={[
                  styles.emptyIconContainer,
                  { backgroundColor: theme.bgSecondary },
                ]}
              >
                <Ionicons
                  name="notifications-off-outline"
                  size={40}
                  color={theme.textMuted}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Estás al día
              </Text>
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                No hay notificaciones de hoy. Te avisaremos cuando haya
                novedades.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <NotificacionItem
              item={item}
              theme={theme}
              onPress={handlePressItem}
              onDelete={handleDelete}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerActionText: { fontSize: 12, fontWeight: "600" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  loadingText: { fontSize: 13, marginTop: 8 },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyText: { fontSize: 13, textAlign: "center", lineHeight: 18 },
  listContainer: { gap: 12, paddingBottom: 24, paddingTop: 4 },
  sectionHeader: { marginBottom: 4, gap: 2 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  sectionHint: { fontSize: 11 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  leftIndicator: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  cardContentWrapper: {
    flexDirection: "row",
    padding: 14,
    gap: 12,
    alignItems: "flex-start",
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  textContent: { flex: 1, gap: 4 },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { fontSize: 14, flex: 1, marginRight: 8 },
  cardBody: { fontSize: 13, lineHeight: 18 },
  dateText: { fontSize: 11, fontWeight: "500" },
  iconoEliminar: {
    width: ACTION_WIDTH,
    justifyContent: "center",
    alignItems: "center",
  },
});
