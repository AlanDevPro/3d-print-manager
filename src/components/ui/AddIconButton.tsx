import { UI } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import type { AppTheme, IconName } from "./types";

type Props = {
  theme: AppTheme;
  /** Icono de la entidad que se agrega (disc, print, cube...). */
  icono: IconName;
  onPress: () => void;
  accesibilidad?: string;
};

export function AddIconButton({ theme, icono, onPress, accesibilidad }: Props) {
  return (
    <TouchableOpacity
      style={[styles.boton, { backgroundColor: theme.primary }]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accesibilidad}
    >
      <Ionicons
        name="add"
        size={14}
        color="#FFFFFF"
        style={{ marginRight: -2 }}
      />
      <Ionicons name={icono} size={16} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: UI.control.alto,
    height: UI.control.alto,
    borderRadius: UI.radio.control,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
});
