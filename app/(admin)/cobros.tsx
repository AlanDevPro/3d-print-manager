// app/(admin)/cobros.tsx
import {
  AdminScreen,
  EmptyState,
  FilterChips,
  InputModal,
  PagoCard,
} from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { usePagosAdmin } from "@/features/admin/hooks/usePagosAdmin";
import type { EstadoPago, PagoAdmin } from "@/features/admin/types";
import { formatMoneda } from "@/features/admin/utils/format";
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
  { value: "pendiente", label: "Por verificar" },
  { value: "confirmado", label: "Confirmados" },
  { value: "rechazado", label: "Rechazados" },
  { value: "todos", label: "Todos" },
] as const;

export default function CobrosAdminScreen() {
  const c = useAdminColors();
  const [filtro, setFiltro] = useState<EstadoPago | "todos">("pendiente");
  const [rechazando, setRechazando] = useState<PagoAdmin | null>(null);
  const {
    pagos,
    loading,
    refreshing,
    error,
    reload,
    busyId,
    confirmar,
    rechazar,
  } = usePagosAdmin(filtro);

  const confirmarPago = (p: PagoAdmin) =>
    Alert.alert(
      "Confirmar pago",
      `${p.empresa} · ${formatMoneda(p.monto, p.moneda)}\nSe extenderá su ${p.planNombre.toLowerCase()} y se reactivará el acceso.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Confirmar", onPress: () => void confirmar(p.id) },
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
    <AdminScreen title="Cobros" subtitle="Pagos de suscripciones">
      <FilterChips options={FILTROS} value={filtro} onChange={setFiltro} />
      {loading && pagos.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={pagos}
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
              icon="wallet-outline"
              title="Sin pagos"
              text="Los cobros registrados aparecerán aquí. Para cobrar, entra al detalle de una empresa."
            />
          }
          renderItem={({ item }) => (
            <PagoCard
              pago={item}
              busy={busyId === item.id}
              onConfirmar={() => confirmarPago(item)}
              onRechazar={() => setRechazando(item)}
            />
          )}
        />
      )}

      <InputModal
        visible={!!rechazando}
        title="Rechazar pago"
        fields={[
          {
            key: "motivo",
            label: "Motivo",
            placeholder: "Ej: comprobante ilegible",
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
