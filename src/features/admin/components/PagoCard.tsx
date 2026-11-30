// src/features/admin/components/PagoCard.tsx
import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { PAGO_META, useAdminColors } from "../constants";
import type { PagoAdmin } from "../types";
import { formatFecha, formatFechaHora, formatMoneda } from "../utils/format";
import { AdminButton } from "./AdminButton";
import { EstadoBadge } from "./EstadoBadge";

interface Props {
  pago: PagoAdmin;
  busy?: boolean;
  mostrarEmpresa?: boolean;
  onConfirmar?: () => void;
  onRechazar?: () => void;
}

export function PagoCard({ pago: p, busy, mostrarEmpresa = true, onConfirmar, onRechazar }: Props) {
  const c = useAdminColors();
  const meta = PAGO_META[p.estado];
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          {mostrarEmpresa && <Text style={[s.empresa, { color: c.text }]} numberOfLines={1}>{p.empresa}</Text>}
          <Text style={[s.plan, { color: c.muted }]}>{p.planNombre} · {p.metodo.toUpperCase()}</Text>
        </View>
        <Text style={[s.monto, { color: c.text }]}>{formatMoneda(p.monto, p.moneda)}</Text>
      </View>

      <View style={s.row}>
        <EstadoBadge label={meta.label} tone={meta.tone} />
        <Text style={[s.fecha, { color: c.muted }]}>{formatFechaHora(p.creadoEn)}</Text>
      </View>

      {!!p.referencia && <Text style={[s.dato, { color: c.text }]}>Ref: {p.referencia}</Text>}
      {p.estado === "confirmado" && p.hasta && (
        <Text style={[s.dato, { color: c.muted }]}>Cubre del {formatFecha(p.desde)} al {formatFecha(p.hasta)}</Text>
      )}
      {p.estado === "rechazado" && !!p.motivoRechazo && <Text style={[s.dato, { color: c.danger }]}>Motivo: {p.motivoRechazo}</Text>}
      {!!p.notas && <Text style={[s.dato, { color: c.muted }]}>{p.notas}</Text>}

      {p.comprobanteUrl && (
        <AdminButton label="Ver comprobante" icon="image-outline" variant="soft" small onPress={() => Linking.openURL(p.comprobanteUrl!)} />
      )}
      {p.estado === "pendiente" && onConfirmar && onRechazar && (
        <View style={s.row}>
          <AdminButton label="Confirmar" icon="checkmark" tone="success" onPress={onConfirmar} loading={busy} flex />
          <AdminButton label="Rechazar" icon="close" tone="danger" variant="soft" onPress={onRechazar} disabled={busy} flex />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  empresa: { fontSize: 16, fontWeight: "800" },
  plan: { fontSize: 12, marginTop: 2 },
  monto: { fontSize: 18, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "space-between" },
  fecha: { fontSize: 11 },
  dato: { fontSize: 13 },
});
