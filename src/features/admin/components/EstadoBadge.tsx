// src/features/admin/components/EstadoBadge.tsx
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAdminColors, type Tone } from "../constants";
import { toneBg, toneColor } from "../utils/tone";

export function EstadoBadge({ label, tone }: { label: string; tone: Tone }) {
  const c = useAdminColors();
  return (
    <View style={[s.badge, { backgroundColor: toneBg(c, tone) }]}>
      <View style={[s.dot, { backgroundColor: toneColor(c, tone) }]} />
      <Text style={[s.text, { color: toneColor(c, tone) }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: "flex-start" },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 12, fontWeight: "700" },
});
