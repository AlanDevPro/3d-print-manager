import { ALPHA, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { AppTheme, IconName } from "./types";

type Props = {
  theme: AppTheme;
  color: string;
  icono: IconName;
  titulo: string;
  subtitulo?: string;
  medida: string;
  total?: string;
  /** Si true, la medida usa el color de alerta; si no, el texto principal. */
  medidaResaltada?: boolean;
  onPress?: () => void;
};

export function AlertCard({
  theme,
  color,
  icono,
  titulo,
  subtitulo,
  medida,
  total,
  medidaResaltada = true,
  onPress,
}: Props) {
  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: conAlpha(color, ALPHA.alerta),
          borderColor: conAlpha(color, ALPHA.borde),
        },
      ]}
      activeOpacity={0.75}
      onPress={onPress}
    >
      <View
        style={[styles.circulo, { backgroundColor: conAlpha(color, "25") }]}
      >
        <Ionicons name={icono} size={22} color={color} />
      </View>
      <View style={styles.datos}>
        <Text
          style={[styles.titulo, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {titulo}
          {!!subtitulo && (
            <Text style={{ color: theme.textSecondary, fontWeight: "500" }}>
              {" "}
              · {subtitulo}
            </Text>
          )}
        </Text>
        <Text
          style={[
            styles.medida,
            { color: medidaResaltada ? color : theme.textPrimary },
          ]}
        >
          {medida}
          {!!total && (
            <Text style={[styles.total, { color: theme.textSecondary }]}>
              {" "}
              / {total}
            </Text>
          )}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    width: 210,
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  circulo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  datos: { flex: 1, justifyContent: "center" },
  titulo: { fontSize: 13, fontWeight: "700" },
  medida: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  total: { fontSize: 11, fontWeight: "400" },
});
