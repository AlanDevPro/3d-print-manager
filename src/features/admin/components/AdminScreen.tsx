// src/features/admin/components/AdminScreen.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAdminColors } from "../constants";

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  children: ReactNode;
}

export function AdminScreen({ title, subtitle, onBack, right, children }: Props) {
  const c = useAdminColors();
  return (
    <SafeAreaView edges={["top"]} style={[s.root, { backgroundColor: c.bg }]}>
      <View style={s.header}>
        {onBack && (
          <Pressable onPress={onBack} hitSlop={10} style={[s.back, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: c.text }]} numberOfLines={1}>{title}</Text>
          {!!subtitle && <Text style={[s.subtitle, { color: c.muted }]} numberOfLines={1}>{subtitle}</Text>}
        </View>
        {right}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  back: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, marginTop: 2 },
});
