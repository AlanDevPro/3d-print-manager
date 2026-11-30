import React from "react";
import { StyleSheet, View } from "react-native";
import type { AppTheme } from "../types";
import { KpiCard } from "./KpiCard";
import type { KpiItem, KpiVariante } from "./types";

type Props = {
  theme: AppTheme;
  items: KpiItem[];
  variante?: KpiVariante;
};

/** Cuadrícula de 2 columnas (útil cuando los KPIs deben verse todos a la vez). */
export function KpiGrid({ theme, items, variante = "detallada" }: Props) {
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <KpiCard
          key={item.id}
          theme={theme}
          item={item}
          variante={variante}
          ancho="48.5%"
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
});
