// src/features/admin/components/FilterChips.tsx
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useAdminColors } from "../constants";

interface Option<T extends string> { value: T; label: string }
interface Props<T extends string> {
  options: ReadonlyArray<Option<T>>;
  value: T;
  onChange: (v: T) => void;
}

export function FilterChips<T extends string>({ options, value, onChange }: Props<T>) {
  const c = useAdminColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row} style={{ flexGrow: 0 }}>
      {options.map((o) => {
        const activo = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[s.chip, { backgroundColor: activo ? c.primary : c.card, borderColor: activo ? c.primary : c.border }]}
          >
            <Text style={[s.text, { color: activo ? c.onPrimary : c.muted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { paddingHorizontal: 20, gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  text: { fontSize: 13, fontWeight: "700" },
});
