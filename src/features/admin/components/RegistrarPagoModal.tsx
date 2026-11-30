// src/features/admin/components/RegistrarPagoModal.tsx
import React from "react";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { METODOS_PAGO, useAdminColors } from "../constants";
import type { MetodoPago, Plan } from "../types";
import { formatMoneda } from "../utils/format";
import { AdminButton } from "./AdminButton";

interface Props {
  visible: boolean;
  empresaNombre: string;
  planes: Plan[];
  loading?: boolean;
  onSubmit: (v: { planId: string; monto: number; metodo: MetodoPago; referencia: string }) => void | Promise<void>;
  onClose: () => void;
}

export function RegistrarPagoModal({ visible, empresaNombre, planes, loading, onSubmit, onClose }: Props) {
  const c = useAdminColors();
  const pagables = planes.filter((p) => p.periodo !== "prueba" && p.activo);
  const [planId, setPlanId] = useState<string>("");
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState<MetodoPago>("qr");
  const [referencia, setReferencia] = useState("");

  useEffect(() => {
    if (!visible) return;
    const inicial = pagables[0];
    setPlanId(inicial?.id ?? "");
    setMonto(inicial ? String(inicial.precio) : "");
    setMetodo("qr");
    setReferencia("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, planes]);

  const elegirPlan = (p: Plan) => { setPlanId(p.id); setMonto(String(p.precio)); };
  const montoNum = Number(monto.replace(",", "."));
  const valido = !!planId && Number.isFinite(montoNum) && montoNum >= 0 && monto.trim() !== "";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[s.overlay, { backgroundColor: c.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[s.sheet, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[s.title, { color: c.text }]}>Registrar cobro</Text>
          <Text style={[s.sub, { color: c.muted }]}>{empresaNombre} · el plan se extiende desde el vencimiento actual.</Text>

          <Text style={[s.label, { color: c.muted }]}>Plan</Text>
          <View style={s.chips}>
            {pagables.map((p) => {
              const on = p.id === planId;
              return (
                <Pressable key={p.id} onPress={() => elegirPlan(p)} style={[s.chip, { borderColor: on ? c.primary : c.border, backgroundColor: on ? `${c.primary}22` : c.bg }]}>
                  <Text style={{ color: on ? c.primary : c.text, fontWeight: "800" }}>{p.nombre}</Text>
                  <Text style={{ color: c.muted, fontSize: 12 }}>{formatMoneda(p.precio, p.moneda)} · {p.duracionDias} días</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[s.label, { color: c.muted }]}>Monto cobrado</Text>
          <TextInput value={monto} onChangeText={setMonto} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={c.muted}
            style={[s.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]} />

          <Text style={[s.label, { color: c.muted }]}>Método</Text>
          <View style={s.chips}>
            {METODOS_PAGO.map((m) => {
              const on = m.value === metodo;
              return (
                <Pressable key={m.value} onPress={() => setMetodo(m.value)} style={[s.pill, { borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primary : c.bg }]}>
                  <Text style={{ color: on ? c.onPrimary : c.text, fontWeight: "700", fontSize: 13 }}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[s.label, { color: c.muted }]}>Referencia (opcional)</Text>
          <TextInput value={referencia} onChangeText={setReferencia} placeholder="N° de transacción / nota" placeholderTextColor={c.muted}
            style={[s.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]} />

          <View style={s.actions}>
            <AdminButton label="Cancelar" variant="soft" tone="muted" onPress={onClose} flex />
            <AdminButton label="Registrar" icon="cash-outline" tone="success" loading={loading} disabled={!valido}
              onPress={() => onSubmit({ planId, monto: montoNum, metodo, referencia })} flex />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", padding: 20 },
  sheet: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 10 },
  title: { fontSize: 18, fontWeight: "800" },
  sub: { fontSize: 12, lineHeight: 18, marginBottom: 4 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
});
