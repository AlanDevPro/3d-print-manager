import { UI } from "@/constants/uiTokens";
import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import type { AppTheme } from "../types";
import { KpiCard } from "./KpiCard";
import type { KpiItem, KpiVariante } from "./types";

type Props = {
  theme: AppTheme;
  items: KpiItem[];
  variante?: KpiVariante;
  /** Padding horizontal del contenedor padre que el carrusel debe "sangrar" hasta el borde. */
  sangrado?: number;
  /** Padding horizontal interno extra (si el padre no tiene padding). */
  paddingLateral?: number;
};

export function KpiCarousel({
  theme,
  items,
  variante = "compacta",
  sangrado = 0,
  paddingLateral = 0,
}: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={sangrado ? { marginHorizontal: -sangrado } : undefined}
      contentContainerStyle={[
        styles.contenido,
        { paddingHorizontal: paddingLateral + sangrado },
      ]}
    >
      {items.map((item) => (
        <KpiCard key={item.id} theme={theme} item={item} variante={variante} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: UI.espaciado.entreCards },
});
