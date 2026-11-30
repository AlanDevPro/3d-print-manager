import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ICON_ACTIVE_COLOR } from "../constants/authTheme";

type Props = React.ComponentProps<typeof TextInput> & {
  icon: keyof typeof Ionicons.glyphMap;
  error?: string;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
};

export default function FormField({
  icon,
  error,
  rightIcon,
  onRightIconPress,
  onFocus,
  onBlur,
  ...inputProps
}: Props) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus: NonNullable<Props["onFocus"]> = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur: NonNullable<Props["onBlur"]> = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const borderStyle = error
    ? styles.inputContainerError
    : isFocused
      ? styles.inputContainerFocused
      : null;

  const iconColor = error ? "#EF4444" : isFocused ? ICON_ACTIVE_COLOR : "#94A3B8";

  return (
    <View style={styles.fieldWrapper}>
      <View style={[styles.inputContainer, borderStyle]}>
        <Ionicons name={icon} size={20} color={iconColor} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholderTextColor="#94A3B8"
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...inputProps}
        />
        {rightIcon && (
          <TouchableOpacity onPress={onRightIconPress} hitSlop={10}>
            <Ionicons name={rightIcon} size={20} color="#64748B" />
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldWrapper: { marginBottom: 12 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  inputContainerFocused: {
    borderColor: ICON_ACTIVE_COLOR,
    backgroundColor: "#F0F9FF",
  },
  inputContainerError: {
    borderColor: "#EF4444",
    backgroundColor: "#FEF2F2",
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "500",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    marginLeft: 2,
    gap: 4,
  },
  errorText: { color: "#EF4444", fontSize: 12, fontWeight: "500" },
});