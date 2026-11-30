import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";
import type { AppTheme } from "./types";

type Props = {
  theme: AppTheme;
  value: string;
  onChangeText: (texto: string) => void;
  placeholder: string;
};

export function SearchBar({ theme, value, onChangeText, placeholder }: Props) {
  return (
    <View
      style={[
        styles.contenedor,
        {
          backgroundColor: theme.bgSecondary,
          borderColor: conAlpha(theme.border, ALPHA.borde),
        },
      ]}
    >
      <Ionicons
        name="search-outline"
        size={UI.control.icono}
        color={theme.textSecondary}
      />
      <TextInput
        style={[styles.input, { color: theme.textPrimary }]}
        placeholder={placeholder}
        placeholderTextColor={conAlpha(theme.textSecondary, ALPHA.placeholder)}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText("")}
          hitSlop={8}
          accessibilityLabel="Limpiar búsqueda"
        >
          <Ionicons name="close-circle" size={16} color={theme.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: UI.control.alto,
    borderRadius: UI.radio.control,
    borderWidth: 1,
  },
  input: { flex: 1, fontSize: 13, paddingVertical: 0 },
});
