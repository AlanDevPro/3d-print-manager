import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { PiezaStock } from "../types";
import { nombreImpresora } from "../utils/piezaFormat";
import { paleta, type AppTheme } from "../utils/paleta";

type Props = {
  theme: AppTheme;
  pieza: PiezaStock;
  aspectRatio?: number;
  compacto?: boolean;
  children?: React.ReactNode;
};

export function PiezaImagen({
  theme,
  pieza,
  aspectRatio = 1,
  compacto = false,
  children,
}: Props) {
  const c = paleta(theme);
  const fs = compacto ? 10 : 12;

  return (
    <View style={[styles.wrap, { backgroundColor: c.fondo, aspectRatio }]}>
      {pieza.imagenUrl ? (
        <Image
          source={{ uri: pieza.imagenUrl }}
          style={styles.imagen}
          resizeMode="cover"
        />
      ) : (
        <Ionicons
          name="cube-outline"
          size={compacto ? 40 : 56}
          color={c.textoSecundario}
        />
      )}

      {pieza.materialTipo ? (
        <View style={[styles.pill, styles.izq]}>
          <View
            style={[
              styles.punto,
              { backgroundColor: pieza.materialColorHex ?? "#999999" },
            ]}
          />
          <Text numberOfLines={1} style={[styles.pillTexto, { fontSize: fs }]}>
            {pieza.materialTipo}
          </Text>
        </View>
      ) : null}

      {pieza.impresoraModelo ? (
        <View style={[styles.pill, styles.der]}>
          <Ionicons name="print-outline" size={fs + 1} color="#fff" />
          <Text numberOfLines={1} style={[styles.pillTexto, { fontSize: fs }]}>
            {nombreImpresora(null, pieza.impresoraModelo)}
          </Text>
        </View>
      ) : null}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  imagen: { width: "100%", height: "100%" },
  pill: {
    position: "absolute",
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: "46%",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(15,23,42,0.78)",
  },
  izq: { left: 8 },
  der: { right: 8 },
  pillTexto: { color: "#fff", fontWeight: "700", flexShrink: 1 },
  punto: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.6)",
  },
});