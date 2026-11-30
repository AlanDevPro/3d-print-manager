// src/features/admin/components/AdminButton.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { useAdminColors, type Tone } from "../constants";
import { toneBg, toneColor } from "../utils/tone";

interface Props {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: Tone;
  variant?: "solid" | "soft";
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  flex?: boolean;
}

export function AdminButton({ label, onPress, icon, tone = "primary", variant = "solid", loading, disabled, small, flex }: Props) {
  const c = useAdminColors();
  const color = toneColor(c, tone);
  const solid = variant === "solid";
  const fg = solid ? c.onPrimary : color;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && s.small,
        flex && { flex: 1 },
        { backgroundColor: solid ? color : toneBg(c, tone), opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 14 : 16} color={fg} />}
          <Text style={[s.label, small && { fontSize: 12 }, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, minHeight: 44 },
  small: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 36, borderRadius: 10 },
  label: { fontSize: 14, fontWeight: "700" },
});
