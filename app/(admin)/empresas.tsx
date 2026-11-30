// app/(admin)/empresas.tsx
import {
  AdminScreen,
  EmpresaCard,
  EmptyState,
  FilterChips,
} from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { useEmpresasAdmin } from "@/features/admin/hooks/useEmpresasAdmin";
import type { EstadoSuscripcion } from "@/features/admin/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const FILTROS = [
  { value: "todas", label: "Todas" },
  { value: "prueba", label: "En prueba" },
  { value: "activa", label: "Activas" },
  { value: "vencida", label: "Vencidas" },
  { value: "suspendida", label: "Suspendidas" },
] as const;

export default function EmpresasAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();
  const [filtro, setFiltro] = useState<EstadoSuscripcion | "todas">("todas");
  const [busqueda, setBusqueda] = useState("");
  const { empresas, total, loading, refreshing, error, reload } =
    useEmpresasAdmin(filtro, busqueda);

  const headerError = error ? (
    <View
      style={[s.errorBox, { backgroundColor: c.card, borderColor: c.danger }]}
    >
      <Text style={[s.errorText, { color: c.danger }]}>{error}</Text>
    </View>
  ) : undefined;

  return (
    <AdminScreen title="Empresas" subtitle={`${total} registradas`}>
      <View
        style={[s.search, { backgroundColor: c.card, borderColor: c.border }]}
      >
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar empresa, propietario, NIT…"
          placeholderTextColor={c.muted}
          style={[s.input, { color: c.text }]}
          autoCorrect={false}
        />
      </View>
      <FilterChips options={FILTROS} value={filtro} onChange={setFiltro} />

      {loading && empresas.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={empresas}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{
            padding: 20,
            paddingTop: 4,
            gap: 10,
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
              icon="business-outline"
              title="Sin resultados"
              text="Prueba con otro filtro o búsqueda."
            />
          }
          renderItem={({ item }) => (
            <EmpresaCard
              empresa={item}
              onPress={() => router.push(`/(admin)/empresa/${item.id}` as Href)}
            />
          )}
        />
      )}
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 15 },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
