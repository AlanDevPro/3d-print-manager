// app/(admin)/auditoria.tsx
import { AdminScreen, EmptyState } from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { useAuditoriaAdmin } from "@/features/admin/hooks/useAuditoriaAdmin";
import { formatFechaHora, textoAccion } from "@/features/admin/utils/format";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function AuditoriaAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();
  const { eventos, loading, refreshing, error, reload } = useAuditoriaAdmin();

  const headerError = error ? (
    <View
      style={[s.errorBox, { backgroundColor: c.card, borderColor: c.danger }]}
    >
      <Text style={[s.errorText, { color: c.danger }]}>{error}</Text>
    </View>
  ) : undefined;

  return (
    <AdminScreen
      title="Auditoría"
      subtitle="Últimas 100 acciones"
      onBack={() => router.back()}
    >
      {loading && eventos.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={eventos}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{
            padding: 20,
            paddingTop: 4,
            gap: 8,
            paddingBottom: 32,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={reload}
              tintColor={c.primary}
            />
          }
          ListHeaderComponent={headerError}
          ListEmptyComponent={
            <EmptyState
              icon="document-text-outline"
              title="Sin actividad"
              text="Las acciones del admin se registrarán aquí."
            />
          }
          renderItem={({ item }) => {
            const extra = Object.entries(item.detalle)
              .filter(([, v]) => v !== null && v !== "")
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join(" · ");
            return (
              <View
                style={[
                  s.item,
                  { backgroundColor: c.card, borderColor: c.border },
                ]}
              >
                <View style={s.row}>
                  <Text style={[s.t, { color: c.text }]}>
                    {textoAccion(item.accion)}
                  </Text>
                  <Text style={{ color: c.muted, fontSize: 11 }}>
                    {formatFechaHora(item.creadoEn)}
                  </Text>
                </View>
                <Text style={{ color: c.muted, fontSize: 12 }}>
                  Por {item.actor}
                </Text>
                {!!extra && (
                  <Text
                    style={{ color: c.muted, fontSize: 11 }}
                    numberOfLines={2}
                  >
                    {extra}
                  </Text>
                )}
              </View>
            );
          }}
        />
      )}
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
  },
  item: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  t: { fontSize: 14, fontWeight: "800", flexShrink: 1 },
});
