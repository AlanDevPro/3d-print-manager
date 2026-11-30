// KPIs derivados de la serie mensual real (ingresos, egresos, intentos de impresión).
import { KpiGrid, type KpiItem } from "@/components/ui/kpi";
import type { IconName } from "@/components/ui/types";
import {
  COLOR_ALERTA,
  COLOR_DANGER,
  COLOR_INFO,
  COLOR_OK,
} from "@/constants/colors";
import { useTheme } from "@/hooks/useTheme";
import React, { useMemo } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { KpiUI, MesFinancieroUI } from "../../types";
import { construirKpis } from "../../utils/finanzasCalculos";

interface Props {
  serie: MesFinancieroUI[];
  moneda: string;
  cargando?: boolean;
}

// Ícono/color por id de KPI. Ajusta los ids a los que devuelve construirKpis.
const ESTILO_KPI: Record<string, { icono: IconName; color: string }> = {
  ingresos: { icono: "cash-outline", color: COLOR_OK },
  egresos: { icono: "trending-down-outline", color: COLOR_DANGER },
  utilidad: { icono: "wallet-outline", color: COLOR_INFO },
};
const ESTILO_POR_DEFECTO = {
  icono: "stats-chart-outline" as IconName,
  color: COLOR_ALERTA,
};

const aKpiItem = (kpi: KpiUI): KpiItem => {
  const esBueno = kpi.invertido ? kpi.deltaPct <= 0 : kpi.deltaPct >= 0;
  const signo = kpi.deltaPct >= 0 ? "+" : "-";
  const estilo = ESTILO_KPI[kpi.id] ?? ESTILO_POR_DEFECTO;

  return {
    id: kpi.id,
    icono: estilo.icono,
    color: estilo.color,
    valor: kpi.valor,
    label: kpi.label,
    serie: kpi.serie,
    tendencia: {
      texto: `${signo}${Math.abs(kpi.deltaPct).toFixed(1)}% vs mes pasado`,
      tipo: esBueno ? "positiva" : "negativa",
    },
  };
};

export default function KPICardsGrid({ serie, moneda, cargando }: Props) {
  const { theme } = useTheme();
  const items = useMemo(
    () => construirKpis(serie, moneda).map(aKpiItem),
    [serie, moneda],
  );

  if (cargando) {
    return (
      <View style={styles.cargando}>
        <ActivityIndicator color={theme.textSecondary} />
      </View>
    );
  }

  if (items.length === 0) return null;

  return <KpiGrid theme={theme} items={items} variante="detallada" />;
}

const styles = StyleSheet.create({
  cargando: { paddingVertical: 24, alignItems: "center" },
});
