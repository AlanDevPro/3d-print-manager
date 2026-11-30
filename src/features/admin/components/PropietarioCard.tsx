// src/features/admin/components/PropietarioCard.tsx
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAdminColors } from "../constants";
import type { PropietarioAdmin } from "../types";
import { abrirWhatsApp, formatFecha } from "../utils/format";
import { AdminButton } from "./AdminButton";
import { EstadoBadge } from "./EstadoBadge";
import { InicialesAvatar } from "./InicialesAvatar";

interface Props { propietario: PropietarioAdmin; busy: boolean; onBloquear: () => void; onActivar: () => void }

export function PropietarioCard({ propietario: p, busy, onBloquear, onActivar }: Props) {
  const c = useAdminColors();
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={s.top}>
        <InicialesAvatar nombre={p.nombre} uri={p.avatarUrl} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.nombre, { color: c.text }]} numberOfLines={1}>{p.nombre}</Text>
          <Text style={[s.sub, { color: c.muted }]} numberOfLines={1}>{p.email}</Text>
        </View>
        <EstadoBadge label={p.activo ? "Activo" : "Bloqueado"} tone={p.activo ? "success" : "danger"} />
      </View>
      <Text style={[s.sub, { color: c.muted }]}>
        {p.empresas} {p.empresas === 1 ? "empresa" : "empresas"} · Registrado {formatFecha(p.creadoEn)} · Último acceso {formatFecha(p.ultimoAcceso)}
      </Text>
      {!p.activo && !!p.motivoBloqueo && <Text style={[s.sub, { color: c.danger }]}>Motivo: {p.motivoBloqueo}</Text>}
      <View style={s.actions}>
        {p.activo ? (
          <AdminButton label="Bloquear cuenta" icon="lock-closed-outline" tone="danger" variant="soft" small onPress={onBloquear} loading={busy} flex />
        ) : (
          <AdminButton label="Reactivar cuenta" icon="lock-open-outline" tone="success" small onPress={onActivar} loading={busy} flex />
        )}
        {!!p.telefono && <AdminButton label="" icon="logo-whatsapp" tone="success" variant="soft" small onPress={() => abrirWhatsApp(p.telefono)} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  nombre: { fontSize: 16, fontWeight: "800" },
  sub: { fontSize: 12 },
  actions: { flexDirection: "row", gap: 8 },
});
