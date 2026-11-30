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
  PanResponder,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  UIManager,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
const SWIPE_THRESHOLD = ACTION_WIDTH * 0.85;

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

/** Ícono de basurero que acompaña el deslizamiento hacia la derecha */
function IconoEliminar({ dragX }: { dragX: Animated.Value }) {
  const translateX = dragX.interpolate({
    inputRange: [0, ACTION_WIDTH],
    outputRange: [-ACTION_WIDTH, 0],
    extrapolateLeft: "clamp",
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
      pointerEvents="none"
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
  const dragX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gestureState) =>
        !eliminando.current &&
        gestureState.dx > 8 &&
        Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5,
      onPanResponderMove: (_evt, gestureState) => {
        if (gestureState.dx > 0) {
          dragX.setValue(Math.min(gestureState.dx, ACTION_WIDTH * 1.2));
        }
      },
      onPanResponderRelease: (_evt, gestureState) => {
        if (gestureState.dx >= SWIPE_THRESHOLD && !eliminando.current) {
          eliminando.current = true;
          Animated.timing(dragX, {
            toValue: ACTION_WIDTH,
            duration: 140,
            useNativeDriver: true,
          }).start(() => {
            onDelete(item.id);
          });
        } else {
          Animated.spring(dragX, {
            toValue: 0,
            useNativeDriver: true,
            friction: 6,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragX, {
          toValue: 0,
          useNativeDriver: true,
          friction: 6,
        }).start();
      },
    }),
  ).current;

  return (
    <View style={styles.swipeRow}>
      <IconoEliminar dragX={dragX} />

      <Animated.View
        style={{ transform: [{ translateX: dragX }] }}
        {...panResponder.panHandlers}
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
                  {
                    color: item.leida ? theme.textSecondary : theme.textPrimary,
                  },
                ]}
                numberOfLines={2}
              >
                {item.cuerpo}
              </Text>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export default function NotificacionesScreen() {
  const router = useRouter();
  const { theme } = useContext(ThemeContext);
  const insets = useSafeAreaInsets();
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

  const subtitle =
    noLeidas > 0 ? "Avisos recientes y pendientes" : "Todas al día";
  const etiquetaSinLeer = noLeidas > 0 ? `${noLeidas} sin leer` : undefined;

  const handleVolverDashboard = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)" as any);
    }
  };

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

  const topSpacing = Math.max(insets.top, 12) + 8;

  const listHeader =
    notificaciones.length > 0 ? (
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Hoy · {fechaHoyLarga()}
        </Text>
        <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
          Desliza a la derecha para eliminar
        </Text>
      </View>
    ) : undefined;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.bgPrimary,
          paddingTop: topSpacing,
        },
      ]}
    >
      <View style={styles.headerWrapper}>
        <ScreenHeader
          theme={theme}
          icono="notifications-outline"
          titulo="Notificaciones"
          subtitulo={subtitle}
          etiqueta={etiquetaSinLeer}
          onBack={handleVolverDashboard}
          acciones={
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
                      style={[
                        styles.headerActionText,
                        { color: theme.primary },
                      ]}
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
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={COLOR_ERROR}
                  />
                </Pressable>
              </View>
            ) : undefined
          }
        />
      </View>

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
          ListHeaderComponent={listHeader}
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
  container: {
    flex: 1,
    paddingHorizontal: 4,
  },
  headerWrapper: {
    paddingBottom: 12,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerActionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    marginTop: 8,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  listContainer: {
    gap: 12,
    paddingBottom: 24,
    paddingTop: 4,
  },
  sectionHeader: {
    marginBottom: 4,
    gap: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  sectionHint: {
    fontSize: 11,
  },
  swipeRow: {
    position: "relative",
    justifyContent: "center",
  },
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
  textContent: {
    flex: 1,
    gap: 4,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  dateText: {
    fontSize: 11,
    fontWeight: "500",
  },
  iconoEliminar: {
    position: "absolute",
    left: 0,
    width: ACTION_WIDTH,
    justifyContent: "center",
    alignItems: "center",
  },
});
