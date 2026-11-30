// src/features/admin/components/SolicitudCard.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { SOLICITUD_META, useAdminColors } from "../constants";
import type { SolicitudAdmin } from "../types";
import { abrirWhatsApp, formatFechaHora } from "../utils/format";
import { AdminButton } from "./AdminButton";
import { EstadoBadge } from "./EstadoBadge";
import { InicialesAvatar } from "./InicialesAvatar";

interface Props {
  solicitud: SolicitudAdmin;
  busy: boolean;
  onAprobar: () => void;
  onRechazar: () => void;
}

function Dato({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const c = useAdminColors();
  if (!text) return null;
  return (
    <View style={s.dato}>
      <Ionicons name={icon} size={14} color={c.muted} />
      <Text style={[s.datoText, { color: c.text }]} numberOfLines={2}>{text}</Text>
    </View>
  );
}

export function SolicitudCard({ solicitud: r, busy, onAprobar, onRechazar }: Props) {
  const c = useAdminColors();
  const meta = SOLICITUD_META[r.estado];
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={s.top}>
        <InicialesAvatar nombre={r.nombre} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.nombre, { color: c.text }]} numberOfLines={1}>{r.nombre}</Text>
          <EstadoBadge label={meta.label} tone={meta.tone} />
        </View>
        <Text style={[s.fecha, { color: c.muted }]}>{formatFechaHora(r.creadaEn)}</Text>
      </View>

      <View style={{ gap: 6 }}>
        <Dato icon="business-outline" text={[r.nombreEmpresa, r.ciudad].filter(Boolean).join(" · ")} />
        <Dato icon="mail-outline" text={r.email} />
        <Dato icon="call-outline" text={r.telefono} />
        <Dato icon="paper-plane-outline" text={r.canal ? `Canal: ${r.canal}` : ""} />
        <Dato icon="chatbubble-ellipses-outline" text={r.mensaje} />
        {r.estado === "rechazada" && <Dato icon="close-circle-outline" text={r.motivoRechazo ? `Motivo: ${r.motivoRechazo}` : "Sin motivo indicado"} />}
      </View>

      {r.estado === "pendiente" ? (
        <>
          <Text style={[s.nota, { color: c.muted }]}>Al aprobar, la empresa inicia con 7 días de prueba gratis.</Text>
          <View style={s.actions}>
            <AdminButton label="Aprobar" icon="checkmark" tone="success" onPress={onAprobar} loading={busy} flex />
            <AdminButton label="Rechazar" icon="close" tone="danger" variant="soft" onPress={onRechazar} disabled={busy} flex />
            {!!r.telefono && (
              <AdminButton label="" icon="logo-whatsapp" tone="success" variant="soft" disabled={busy}
                onPress={() => abrirWhatsApp(r.telefono, `Hola ${r.nombre}, te escribimos por tu solicitud para ser propietario.`)} />
            )}
          </View>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  nombre: { fontSize: 16, fontWeight: "800" },
  fecha: { fontSize: 11 },
  dato: { flexDirection: "row", alignItems: "center", gap: 8 },
  datoText: { fontSize: 13, flex: 1 },
  nota: { fontSize: 12 },
  actions: { flexDirection: "row", gap: 8 },
});
