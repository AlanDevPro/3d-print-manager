import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AppTheme } from "../types";
import type { KpiItem } from "./types";

type Props = { theme: AppTheme; item: KpiItem };

/** Icono a la izquierda + valor y etiqueta cortos. Para Pedidos / Inventario. */
export function KpiCardCompacta({ theme, item }: Props) {
  return (
    <Pressable
      disabled={!item.onPress}
      onPress={item.onPress}
      style={[
        styles.card,
        {
          backgroundColor: theme.bgSecondary,
          borderColor: conAlpha(theme.border, ALPHA.borde),
        },
      ]}
    >
      <View
        style={[
          styles.iconoCaja,
          { backgroundColor: conAlpha(item.color, ALPHA.suave) },
        ]}
      >
        <Ionicons name={item.icono} size={20} color={item.color} />
      </View>
      <View style={styles.textos}>
        <Text
          style={[styles.valor, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {item.valor}
        </Text>
        <Text
          style={[styles.label, { color: theme.textSecondary }]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minWidth: 132,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: UI.radio.tarjeta,
    borderWidth: 1,
  },
  iconoCaja: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { gap: 1 },
  valor: { fontSize: 16, fontWeight: "800" },
  label: { fontSize: 12 },
});
