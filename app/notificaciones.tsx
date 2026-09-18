//app/notificaciones.tsx
import { ThemeContext } from "@/context/ThemeContext";
import { useNotificaciones } from "@/features/notificaciones/hooks/useNotificaciones";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useContext } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function NotificacionesScreen() {
  const router = useRouter();
  const { theme } = useContext(ThemeContext);

  // Consumimos directamente desde el feature limpio
  const { notificaciones, cargando, marcarLeida, marcarTodo } =
    useNotificaciones();

  const handlePressItem = async (item: any) => {
    if (!item.leida) {
      await marcarLeida(item.id);
    }
    const pedidoId = item.data?.pedidoId;
    if (pedidoId) {
      router.push(`/pedidos/${pedidoId}` as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bgPrimary }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Notificaciones
        </Text>
        <Pressable onPress={marcarTodo} hitSlop={8}>
          <Text style={[styles.marcarLeidasText, { color: theme.primary }]}>
            Leer todas
          </Text>
        </Pressable>
      </View>

      {cargando ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : notificaciones.length === 0 ? (
        <View style={styles.center}>
          <Ionicons
            name="notifications-off-outline"
            size={48}
            color={theme.textMuted}
          />
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            No tienes notificaciones por el momento.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notificaciones}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <Pressable
              style={[
                styles.card,
                {
                  backgroundColor: item.leida
                    ? theme.bgSecondary
                    : theme.primary + "10",
                  borderColor: theme.border,
                },
              ]}
              onPress={() => handlePressItem(item)}
            >
              <View style={styles.cardHeader}>
                <View style={styles.titleRow}>
                  {!item.leida && (
                    <View
                      style={[styles.dot, { backgroundColor: theme.primary }]}
                    />
                  )}
                  <Text
                    style={[styles.cardTitle, { color: theme.textPrimary }]}
                  >
                    {item.titulo}
                  </Text>
                </View>
                <Text style={[styles.dateText, { color: theme.textMuted }]}>
                  {new Date(item.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
              <Text
                style={[styles.cardBody, { color: theme.textSecondary }]}
                numberOfLines={2}
              >
                {item.cuerpo}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingVertical: 8,
  },
  title: { fontSize: 18, fontWeight: "700" },
  marcarLeidasText: { fontSize: 13, fontWeight: "600" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, textAlign: "center" },
  listContainer: { gap: 10, paddingBottom: 20 },
  card: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 4 },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cardTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  cardBody: { fontSize: 12, lineHeight: 16 },
  dateText: { fontSize: 10 },
});
