// app/(admin)/planes.tsx  —  Precios y estado de los planes
import React from "react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { AdminButton, AdminScreen, EstadoBadge } from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { usePlanesAdmin } from "@/features/admin/hooks/usePlanesAdmin";

export default function PlanesAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();
  const { planes, loading, busyId, actualizar } = usePlanesAdmin(false);
  const [precios, setPrecios] = useState<Record<string, string>>({});

  const guardar = async (id: string, actual: number) => {
    const n = Number((precios[id] ?? String(actual)).replace(",", "."));
    if (!Number.isFinite(n) || n < 0) return Alert.alert("Precio inválido");
    if (await actualizar(id, { precio: n })) Alert.alert("Precio actualizado", "Aplica a los próximos cobros.");
  };

  return (
    <AdminScreen title="Planes y precios" subtitle="Configuración de suscripciones" onBack={() => router.back()}>
      {loading && planes.length === 0 ? (
        <ActivityIndicator color={c.primary} style={{ marginTop: 32 }} />
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          {planes.map((p) => {
            const esPrueba = p.periodo === "prueba";
            const valor = precios[p.id] ?? String(p.precio);
            return (
              <View key={p.id} style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.h, { color: c.text }]}>{p.nombre}</Text>
                    <Text style={{ color: c.muted, fontSize: 12 }}>{p.duracionDias} días de acceso</Text>
                  </View>
                  <EstadoBadge label={p.activo ? "Activo" : "Oculto"} tone={p.activo ? "success" : "muted"} />
                </View>
                {esPrueba ? (
                  <Text style={{ color: c.muted, fontSize: 12 }}>Se asigna automáticamente al crear una empresa. Una sola vez por empresa.</Text>
                ) : (
                  <>
                    <Text style={{ color: c.muted, fontSize: 12, fontWeight: "700" }}>Precio ({p.moneda})</Text>
                    <View style={s.row}>
                      <TextInput value={valor} onChangeText={(t) => setPrecios((x) => ({ ...x, [p.id]: t }))}
                        keyboardType="decimal-pad" style={[s.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]} />
                      <AdminButton label="Guardar" onPress={() => void guardar(p.id, p.precio)} loading={busyId === p.id} />
                    </View>
                    <View style={[s.row, { justifyContent: "space-between" }]}>
                      <Text style={{ color: c.text, fontSize: 13 }}>Disponible para cobrar</Text>
                      <Switch value={p.activo} onValueChange={(v) => void actualizar(p.id, { activo: v })} />
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 12, paddingBottom: 32 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  h: { fontSize: 17, fontWeight: "800" },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
});
