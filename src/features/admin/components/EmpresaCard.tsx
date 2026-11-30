// src/features/admin/components/EmpresaCard.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SUSCRIPCION_META, useAdminColors } from "../constants";
import type { EmpresaAdmin } from "../types";
import { textoVencimiento } from "../utils/format";
import { EstadoBadge } from "./EstadoBadge";
import { InicialesAvatar } from "./InicialesAvatar";

export function EmpresaCard({ empresa: e, onPress }: { empresa: EmpresaAdmin; onPress: () => void }) {
  const c = useAdminColors();
  const meta = SUSCRIPCION_META[e.estado];
  const urgente = e.diasRestantes !== null && e.diasRestantes <= 3 && (e.estado === "prueba" || e.estado === "activa");
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}>
      <InicialesAvatar nombre={e.nombre} uri={e.logoUrl} size={48} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[s.nombre, { color: c.text }]} numberOfLines={1}>{e.nombre}</Text>
        <Text style={[s.sub, { color: c.muted }]} numberOfLines={1}>{e.propietarioNombre}{e.ciudad ? ` · ${e.ciudad}` : ""}</Text>
        <View style={s.row}>
          <EstadoBadge label={meta.label} tone={meta.tone} />
          <Text style={[s.venc, { color: urgente || e.estado === "vencida" ? c.danger : c.muted }]} numberOfLines={1}>
            {e.planNombre} · {textoVencimiento(e.diasRestantes)}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 18, padding: 14 },
  nombre: { fontSize: 16, fontWeight: "800" },
  sub: { fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  venc: { fontSize: 11, fontWeight: "600", flexShrink: 1 },
});
