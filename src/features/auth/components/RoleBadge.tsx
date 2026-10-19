import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { getRoleBadgeConfig } from "../utils/rol";

export function RoleBadge({ rol }: { rol?: string | null }) {
  const { theme, isDark } = useTheme();
  const config = getRoleBadgeConfig(rol);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? theme.borderLight : config.bg,
          borderColor: config.border,
        },
      ]}
    >
      <Ionicons name={config.icon} size={13} color={config.text} />
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  text: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
});
