import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

interface Props {
  icono: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
  loading?: boolean;
  disabled?: boolean;
  chevron?: boolean;
}

export function MenuItemRow({
  icono,
  label,
  onPress,
  color,
  loading = false,
  disabled = false,
  chevron = true,
}: Props) {
  const { theme } = useTheme();
  const tint = color ?? theme.textPrimary;

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.borderLight },
      ]}
    >
      <View style={styles.left}>
        {loading ? (
          <ActivityIndicator size="small" color={tint} />
        ) : (
          <Ionicons name={icono} size={20} color={tint} />
        )}
        <Text style={[styles.label, { color: tint }]}>{label}</Text>
      </View>
      {chevron && (
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 14, fontWeight: "500" },
});
