// app/(admin)/index.tsx  —  Panel
import React from "react";
import { useRouter, type Href } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AdminScreen, EmpresaCard, EmptyState, StatCard } from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { useDashboardAdmin } from "@/features/admin/hooks/useDashboardAdmin";
import { formatMoneda } from "@/features/admin/utils/format";

export default function PanelAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();
  const { metricas: m, porVencer, loading, refreshing, error, reload } = useDashboardAdmin();
  const go = (path: string) => router.push(path as Href);

  return (
    <AdminScreen title="Panel" subtitle="Resumen de la plataforma">
      {loading && !m ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 48 }} />
      ) : (
        <ScrollView
          contentContainerStyle={s.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={c.primary} />}
        >
          {error && <Text style={{ color: c.danger }}>{error}</Text>}

          {m && (m.solicitudesPendientes > 0 || m.pagosPendientes > 0) && (
            <View style={s.grid}>
              {m.solicitudesPendientes > 0 && (
                <StatCard label="Solicitudes por revisar" value={m.solicitudesPendientes} icon="person-add-outline" tone="warning" onPress={() => go("/(admin)/solicitudes")} />
              )}
              {m.pagosPendientes > 0 && (
                <StatCard label="Pagos por verificar" value={m.pagosPendientes} icon="wallet-outline" tone="warning" onPress={() => go("/(admin)/cobros")} />
              )}
            </View>
          )}

          <Text style={[s.section, { color: c.text }]}>Ingresos por suscripciones</Text>
          <View style={s.grid}>
            <StatCard label="Esta semana" value={formatMoneda(m?.ingresosSemana ?? 0)} icon="trending-up-outline" tone="success" />
            <StatCard label="Este mes" value={formatMoneda(m?.ingresosMes ?? 0)} icon="cash-outline" tone="success" />
          </View>

          <Text style={[s.section, { color: c.text }]}>Empresas</Text>
          <View style={s.grid}>
            <StatCard label="Total" value={m?.empresasTotal ?? 0} icon="business-outline" onPress={() => go("/(admin)/empresas")} />
            <StatCard label="En prueba" value={m?.enPrueba ?? 0} icon="flask-outline" tone="info" />
            <StatCard label="Activas" value={m?.activas ?? 0} icon="checkmark-circle-outline" tone="success" />
            <StatCard label="Vencidas" value={m?.vencidas ?? 0} icon="time-outline" tone="danger" />
            <StatCard label="Suspendidas" value={m?.suspendidas ?? 0} icon="pause-circle-outline" tone="warning" />
            <StatCard label="Vencen en ≤ 3 días" value={m?.porVencer ?? 0} icon="alarm-outline" tone="warning" />
          </View>

          <Text style={[s.section, { color: c.text }]}>Por vencer pronto</Text>
          {porVencer.length === 0 ? (
            <EmptyState icon="shield-checkmark-outline" title="Todo al día" text="Ninguna empresa vence en los próximos 3 días." />
          ) : (
            <View style={{ gap: 10 }}>
              {porVencer.map((e) => (
                <EmpresaCard key={e.id} empresa={e} onPress={() => go(`/(admin)/empresa/${e.id}`)} />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 14, paddingBottom: 32 },
  section: { fontSize: 16, fontWeight: "800", marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
