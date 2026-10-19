import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PiezaStock } from "../types";
import { formatearMoneda } from "../utils/formatters";
import { formatearGramos, formatearTiempo } from "../utils/piezaFormat";
import { paleta, type AppTheme } from "../utils/paleta";
import { PiezaImagen } from "./PiezaImagen";

type Props = {
  theme: AppTheme;
  pieza: PiezaStock;
  onPress?: () => void;
};

export function PiezaCard({ theme, pieza, onPress }: Props) {
  const c = paleta(theme);
  const colorStock = pieza.bajoStock ? c.peligro : c.exito;
  const textoStock = pieza.bajoStock
    ? `Bajo stock · ${pieza.cantidad}`
    : `${pieza.cantidad} ${pieza.cantidad === 1 ? "ud." : "uds."}`;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: c.superficie,
          borderColor: c.borde,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <PiezaImagen theme={theme} pieza={pieza} aspectRatio={1.05} compacto>
        <View style={[styles.stockChip, { backgroundColor: colorStock }]}>
          <Text style={styles.stockChipTexto}>{textoStock}</Text>
        </View>
      </PiezaImagen>

      <View style={styles.info}>
        <View style={styles.catFila}>
          <View
            style={[
              styles.catPunto,
              { backgroundColor: pieza.categoriaColor ?? c.textoSecundario },
            ]}
          />
          <Text
            numberOfLines={1}
            style={[styles.catTexto, { color: c.textoSecundario }]}
          >
            {pieza.categoriaNombre ?? "Sin categoría"}
          </Text>
        </View>

        <Text numberOfLines={2} style={[styles.nombre, { color: c.texto }]}>
          {pieza.nombre}
        </Text>

        <View style={styles.statsFila}>
          <View style={[styles.stat, { backgroundColor: c.fondo }]}>
            <Ionicons
              name="time-outline"
              size={13}
              color={c.textoSecundario}
            />
            <Text numberOfLines={1} style={[styles.statTexto, { color: c.texto }]}>
              {formatearTiempo(pieza.tiempoImpresionHoras)}
            </Text>
          </View>
          <View style={[styles.stat, { backgroundColor: c.fondo }]}>
            <Ionicons
              name="layers-outline"
              size={13}
              color={c.textoSecundario}
            />
            <Text numberOfLines={1} style={[styles.statTexto, { color: c.texto }]}>
              {formatearGramos(pieza.pesoGramos)}
            </Text>
          </View>
        </View>

        <View style={[styles.footer, { borderTopColor: c.borde }]}>
          <View>
            <Text style={[styles.footerEtiqueta, { color: c.textoSecundario }]}>
              Costo est.
            </Text>
            <Text style={[styles.costo, { color: c.texto }]}>
              {formatearMoneda(pieza.costoEstimado)}
            </Text>
          </View>
          <View style={styles.derecha}>
            <Text style={[styles.footerEtiqueta, { color: c.textoSecundario }]}>
              Venta
            </Text>
            <Text style={[styles.precio, { color: c.primario }]}>
              {formatearMoneda(pieza.precioVenta)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    flexBasis: 0,
    maxWidth: "48%",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  stockChip: {
    position: "absolute",
    bottom: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stockChipTexto: { color: "#fff", fontSize: 10, fontWeight: "800" },
  info: { padding: 10, gap: 6 },
  catFila: { flexDirection: "row", alignItems: "center", gap: 5 },
  catPunto: { width: 7, height: 7, borderRadius: 4 },
  catTexto: { fontSize: 11, fontWeight: "600", flexShrink: 1 },
  nombre: { fontSize: 14, fontWeight: "800", minHeight: 36 },
  statsFila: { flexDirection: "row", gap: 6 },
  stat: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statTexto: { fontSize: 11, fontWeight: "700", flexShrink: 1 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    marginTop: 2,
  },
  derecha: { alignItems: "flex-end" },
  footerEtiqueta: { fontSize: 10, fontWeight: "600" },
  costo: { fontSize: 13, fontWeight: "700" },
  precio: { fontSize: 14, fontWeight: "800" },
});