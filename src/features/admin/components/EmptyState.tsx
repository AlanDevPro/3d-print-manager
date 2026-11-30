// src/features/admin/components/EmptyState.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useAdminColors } from "../constants";

interface Props { icon?: keyof typeof Ionicons.glyphMap; title: string; text?: string }

export function EmptyState({ icon = "file-tray-outline", title, text }: Props) {
  const c = useAdminColors();
  return (
    <View style={s.box}>
      <Ionicons name={icon} size={44} color={c.muted} />
      <Text style={[s.title, { color: c.text }]}>{title}</Text>
      {!!text && <Text style={[s.text, { color: c.muted }]}>{text}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  box: { alignItems: "center", paddingVertical: 56, paddingHorizontal: 32, gap: 8 },
  title: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  text: { fontSize: 13, textAlign: "center", lineHeight: 19 },
});
