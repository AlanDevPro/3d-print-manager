import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

interface Props {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  isEditing: boolean;
  keyboardType?: "default" | "number-pad" | "phone-pad" | "url";
  icono?: keyof typeof Ionicons.glyphMap;
  iconoColor?: string;
  autoCapitalize?: "none" | "sentences";
  placeholder?: string;
}

export function CampoEditable({
  label,
  value,
  onChangeText,
  isEditing,
  keyboardType,
  icono,
  iconoColor,
  autoCapitalize,
  placeholder,
}: Props) {
  const { theme } = useTheme();
  const icon = icono ? (
    <Ionicons
      name={icono}
      size={16}
      color={iconoColor ?? theme.textMuted}
      style={styles.icono}
    />
  ) : null;

  return (
    <View style={styles.campo}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        {label}
      </Text>

      {isEditing ? (
        <View
          style={[
            styles.inputRow,
            {
              borderBottomColor: theme.primary,
              backgroundColor: theme.bgPrimary,
            },
          ]}
        >
          {icon}
          <TextInput
            style={[styles.input, { color: theme.textPrimary }]}
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize ?? "sentences"}
            placeholder={placeholder}
            placeholderTextColor={theme.textMuted}
          />
        </View>
      ) : (
        <View style={styles.readOnlyRow}>
          {icon}
          <Text
            style={[
              styles.valueReadOnly,
              { color: value ? theme.textPrimary : theme.textMuted },
            ]}
          >
            {value || "No especificado"}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { gap: 4 },
  label: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 8,
  },
  readOnlyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    gap: 8,
  },
  icono: { width: 18 },
  input: { flex: 1, fontSize: 14, padding: 0 },
  valueReadOnly: { fontSize: 14, fontWeight: "500" },
});
