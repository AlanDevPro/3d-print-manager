// src/components/ui/ParametroCampo.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { colors, radii, spacing } from "../../constants/theme";

interface ParametroCampoNumeroProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  sufijo?: string;
  keyboardType?: "numeric" | "decimal-pad";
  icon?: keyof typeof Ionicons.glyphMap;
}

export function ParametroCampoNumero({
  label,
  value,
  onChange,
  sufijo,
  keyboardType = "decimal-pad",
  icon,
}: ParametroCampoNumeroProps) {
  return (
    <View style={styles.fila}>
      {label ? (
        <View style={styles.labelContainer}>
          {icon && <Ionicons name={icon} size={14} color={colors.primary} />}
          <Text style={styles.label}>{label}</Text>
        </View>
      ) : null}
      <View style={styles.inputWrap}>
        <TextInput
          style={styles.input}
          value={String(value)}
          onChangeText={(texto) => {
            const limpio = texto.replace(",", ".").replace(/[^0-9.]/g, "");
            onChange(limpio === "" ? 0 : Number(limpio));
          }}
          keyboardType={keyboardType}
          placeholderTextColor={colors.textMuted}
        />
        {sufijo ? <Text style={styles.sufijo}>{sufijo}</Text> : null}
      </View>
    </View>
  );
}

interface ParametroCampoTextoProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function ParametroCampoTexto({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  icon,
}: ParametroCampoTextoProps) {
  return (
    <View style={styles.fila}>
      {label ? (
        <View style={styles.labelContainer}>
          {icon && <Ionicons name={icon} size={14} color={colors.primary} />}
          <Text style={styles.label}>{label}</Text>
        </View>
      ) : null}
      <TextInput
        style={[
          styles.input,
          styles.inputTexto,
          multiline && styles.inputMultiline,
        ]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
      />
    </View>
  );
}

interface ParametroCampoSwitchProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon?: keyof typeof Ionicons.glyphMap;
}

export function ParametroCampoSwitch({
  label,
  value,
  onChange,
  icon,
}: ParametroCampoSwitchProps) {
  return (
    <View style={[styles.fila, styles.filaSwitch]}>
      <View style={styles.labelContainer}>
        {icon && <Ionicons name={icon} size={14} color={colors.primary} />}
        <Text style={styles.label}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primarySoft }}
        thumbColor={value ? colors.primary : colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    gap: spacing.xs / 2,
  },
  filaSwitch: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  labelContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text,
    paddingVertical: spacing.sm,
    fontSize: 14,
  },
  inputTexto: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
  },
  inputMultiline: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  sufijo: {
    color: colors.textMuted,
    fontSize: 12,
    marginLeft: spacing.xs,
  },
});
