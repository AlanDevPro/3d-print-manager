import { COLOR_DANGER } from "@/constants/colors";
import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AppTheme, IconName } from "./types";

type Props = {
  theme: AppTheme;
  icono?: IconName;
  onPress: () => void;
  accesibilidad: string;
  badge?: number;
  deshabilitado?: boolean;
  /** Contenido propio (ej. avatar). Reemplaza al icono. */
  children?: React.ReactNode;
};

export function HeaderIconButton({
  theme,
  icono,
  onPress,
  accesibilidad,
  badge = 0,
  deshabilitado,
  children,
}: Props) {
  return (
    <Pressable
      style={[
        styles.boton,
        {
          backgroundColor: theme.bgSecondary || theme.bgPrimary,
          borderColor: conAlpha(theme.border, ALPHA.borde),
        },
        deshabilitado && styles.deshabilitado,
      ]}
      onPress={onPress}
      disabled={deshabilitado}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accesibilidad}
    >
      {children ??
        (icono ? (
          <Ionicons name={icono} size={17} color={theme.textPrimary} />
        ) : null)}

      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeTexto}>{badge > 9 ? "9+" : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: UI.control.headerBoton,
    height: UI.control.headerBoton,
    borderRadius: UI.radio.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deshabilitado: { opacity: 0.4 },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOR_DANGER,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  badgeTexto: { color: "#FFFFFF", fontSize: 9, fontWeight: "bold" },
});
