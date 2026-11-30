// src/features/admin/components/InputModal.tsx
import React from "react";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions,
} from "react-native";
import { useAdminColors, type Tone } from "../constants";
import { AdminButton } from "./AdminButton";

export interface InputField {
  key: string;
  label: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  required?: boolean;
  initialValue?: string;
}

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  fields: InputField[];
  submitLabel: string;
  tone?: Tone;
  loading?: boolean;
  onSubmit: (values: Record<string, string>) => void | Promise<void>;
  onClose: () => void;
}

export function InputModal({ visible, title, message, fields, submitLabel, tone = "primary", loading, onSubmit, onClose }: Props) {
  const c = useAdminColors();
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (visible) setValues(Object.fromEntries(fields.map((f) => [f.key, f.initialValue ?? ""])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const faltan = fields.some((f) => f.required && !values[f.key]?.trim());

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[s.overlay, { backgroundColor: c.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[s.sheet, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[s.title, { color: c.text }]}>{title}</Text>
          {!!message && <Text style={[s.message, { color: c.muted }]}>{message}</Text>}
          {fields.map((f) => (
            <View key={f.key} style={{ gap: 6 }}>
              <Text style={[s.label, { color: c.muted }]}>{f.label}{f.required ? " *" : ""}</Text>
              <TextInput
                value={values[f.key] ?? ""}
                onChangeText={(t) => setValues((p) => ({ ...p, [f.key]: t }))}
                placeholder={f.placeholder}
                placeholderTextColor={c.muted}
                keyboardType={f.keyboardType}
                multiline={f.multiline}
                style={[s.input, f.multiline && { height: 90, textAlignVertical: "top" }, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]}
              />
            </View>
          ))}
          <View style={s.actions}>
            <AdminButton label="Cancelar" variant="soft" tone="muted" onPress={onClose} flex />
            <AdminButton label={submitLabel} tone={tone} onPress={() => onSubmit(values)} loading={loading} disabled={faltan} flex />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", padding: 20 },
  sheet: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  title: { fontSize: 18, fontWeight: "800" },
  message: { fontSize: 13, lineHeight: 19 },
  label: { fontSize: 12, fontWeight: "700" },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
});
