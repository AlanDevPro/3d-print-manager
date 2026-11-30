// app/(admin)/propietarios.tsx
import {
  AdminScreen,
  EmptyState,
  InputModal,
  PropietarioCard,
} from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { usePropietariosAdmin } from "@/features/admin/hooks/usePropietariosAdmin";
import type { PropietarioAdmin } from "@/features/admin/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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

export default function PropietariosAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [bloqueando, setBloqueando] = useState<PropietarioAdmin | null>(null);
  const {
    propietarios,
    loading,
    refreshing,
    error,
    reload,
    busyId,
    setActivo,
  } = usePropietariosAdmin(busqueda);

  const headerError = error ? (
    <View
      style={[s.errorBox, { backgroundColor: c.card, borderColor: c.danger }]}
    >
      <Text style={[s.errorText, { color: c.danger }]}>{error}</Text>
    </View>
  ) : undefined;

  return (
    <AdminScreen
      title="Propietarios"
      subtitle={`${propietarios.length} cuentas`}
      onBack={() => router.back()}
    >
      <View
        style={[s.search, { backgroundColor: c.card, borderColor: c.border }]}
      >
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar por nombre, correo o teléfono"
          placeholderTextColor={c.muted}
          style={[s.input, { color: c.text }]}
          autoCorrect={false}
        />
      </View>
      {loading && propietarios.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={propietarios}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{
            padding: 20,
            paddingTop: 4,
            gap: 12,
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
              icon="people-outline"
              title="Sin propietarios"
              text="Aparecerán al aprobar solicitudes."
            />
          }
          renderItem={({ item }) => (
            <PropietarioCard
              propietario={item}
              busy={busyId === item.id}
              onBloquear={() => setBloqueando(item)}
              onActivar={() => void setActivo(item.id, true)}
            />
          )}
        />
      )}
      <InputModal
        visible={!!bloqueando}
        title="Bloquear cuenta"
        message={
          bloqueando
            ? `${bloqueando.nombre} no podrá ingresar a la app.`
            : undefined
        }
        fields={[{ key: "motivo", label: "Motivo", multiline: true }]}
        submitLabel="Bloquear"
        tone="danger"
        loading={!!bloqueando && busyId === bloqueando.id}
        onClose={() => setBloqueando(null)}
        onSubmit={async ({ motivo }) => {
          if (bloqueando && (await setActivo(bloqueando.id, false, motivo))) {
            setBloqueando(null);
          }
        }}
      />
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
