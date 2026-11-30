// app/(admin)/solicitudes.tsx
import {
  AdminScreen,
  EmptyState,
  FilterChips,
  InputModal,
  SolicitudCard,
} from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { useSolicitudesAdmin } from "@/features/admin/hooks/useSolicitudesAdmin";
import type { EstadoSolicitud, SolicitudAdmin } from "@/features/admin/types";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

const FILTROS = [
  { value: "pendiente", label: "Pendientes" },
  { value: "aprobada", label: "Aprobadas" },
  { value: "rechazada", label: "Rechazadas" },
  { value: "todas", label: "Todas" },
] as const;

export default function SolicitudesAdminScreen() {
  const c = useAdminColors();
  const [filtro, setFiltro] = useState<EstadoSolicitud | "todas">("pendiente");
  const [rechazando, setRechazando] = useState<SolicitudAdmin | null>(null);
  const {
    solicitudes,
    loading,
    refreshing,
    error,
    reload,
    busyId,
    aprobar,
    rechazar,
  } = useSolicitudesAdmin(filtro);

  const confirmarAprobacion = (sol: SolicitudAdmin) =>
    Alert.alert(
      "Aprobar propietario",
      `${sol.nombre} podrá crear su empresa y recibirá 7 días de prueba gratis.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Aprobar", onPress: () => void aprobar(sol.id) },
      ],
    );

  const headerError = error ? (
    <View
      style={[s.errorBox, { backgroundColor: c.card, borderColor: c.danger }]}
    >
      <Text style={[s.errorText, { color: c.danger }]}>{error}</Text>
    </View>
  ) : undefined;

  return (
    <AdminScreen
      title="Solicitudes"
      subtitle="Personas que quieren ser propietarios"
    >
      <FilterChips options={FILTROS} value={filtro} onChange={setFiltro} />
      {loading && solicitudes.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={solicitudes}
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
              icon="person-add-outline"
              title="Sin solicitudes"
              text="No hay solicitudes en este estado."
            />
          }
          renderItem={({ item }) => (
            <SolicitudCard
              solicitud={item}
              busy={busyId === item.id}
              onAprobar={() => confirmarAprobacion(item)}
              onRechazar={() => setRechazando(item)}
            />
          )}
        />
      )}

      <InputModal
        visible={!!rechazando}
        title="Rechazar solicitud"
        message={
          rechazando
            ? `Se notificará el rechazo de ${rechazando.nombre}.`
            : undefined
        }
        fields={[
          {
            key: "motivo",
            label: "Motivo",
            placeholder: "Ej: datos incompletos",
            multiline: true,
          },
        ]}
        submitLabel="Rechazar"
        tone="danger"
        loading={!!rechazando && busyId === rechazando.id}
        onClose={() => setRechazando(null)}
        onSubmit={async ({ motivo }) => {
          if (rechazando && (await rechazar(rechazando.id, motivo))) {
            setRechazando(null);
          }
        }}
      />
    </AdminScreen>
  );
}

const s = StyleSheet.create({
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
