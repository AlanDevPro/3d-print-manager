// src/features/admin/components/StatCard.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAdminColors, type Tone } from "../constants";
import { toneBg, toneColor } from "../utils/tone";

interface Props {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: Tone;
  onPress?: () => void;
}

export function StatCard({ label, value, icon, tone = "primary", onPress }: Props) {
  const c = useAdminColors();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[s.icon, { backgroundColor: toneBg(c, tone) }]}>
        <Ionicons name={icon} size={18} color={toneColor(c, tone)} />
      </View>
      <Text style={[s.value, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={[s.label, { color: c.muted }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flex: 1, minWidth: "46%", borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  value: { fontSize: 24, fontWeight: "800" },
  label: { fontSize: 12, fontWeight: "600" },
});
