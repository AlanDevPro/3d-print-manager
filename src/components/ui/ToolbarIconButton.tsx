import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import type { AppTheme, IconName } from "./types";

type Props = {
  theme: AppTheme;
  icono: IconName;
  /** Cuando hay un filtro aplicado: resalta el botón y muestra un punto. */
  activo?: boolean;
  onPress: () => void;
  accesibilidad?: string;
};

export function ToolbarIconButton({
  theme,
  icono,
  activo = false,
  onPress,
  accesibilidad,
}: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.boton,
        {
          backgroundColor: theme.bgSecondary,
          borderColor: conAlpha(theme.border, ALPHA.borde),
        },
        activo && {
          borderColor: theme.primary,
          backgroundColor: conAlpha(theme.primary, ALPHA.relleno),
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accesibilidad}
    >
      <Ionicons
        name={icono}
        size={UI.control.icono}
        color={activo ? theme.primary : theme.textSecondary}
      />
      {activo && (
        <View style={[styles.punto, { backgroundColor: theme.primary }]} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: UI.control.alto,
    height: UI.control.alto,
    borderRadius: UI.radio.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  punto: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
