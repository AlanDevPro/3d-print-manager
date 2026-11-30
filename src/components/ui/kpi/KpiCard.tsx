import React from "react";
import { DimensionValue } from "react-native";
import type { AppTheme } from "../types";
import { KpiCardCompacta } from "./KpiCardCompacta";
import { KpiCardDetallada } from "./KpiCardDetallada";
import type { KpiItem, KpiVariante } from "./types";

type Props = {
  theme: AppTheme;
  item: KpiItem;
  variante?: KpiVariante;
  ancho?: DimensionValue;
};

export function KpiCard({ theme, item, variante = "compacta", ancho }: Props) {
  return variante === "detallada" ? (
    <KpiCardDetallada theme={theme} item={item} ancho={ancho} />
  ) : (
    <KpiCardCompacta theme={theme} item={item} />
  );
}
