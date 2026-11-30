import { KpiCarousel, type KpiItem } from "@/components/ui/kpi";
import type { AppTheme } from "@/components/ui/types";
import { formatBs } from "@/utils/format";
import React from "react";
import { COLOR_ALERTA, COLOR_LIBRE, COLOR_OCUPADA } from "../constants/colors";
import { DashboardKpis as DashboardKpisData } from "../types";

type Props = { theme: AppTheme; kpis: DashboardKpisData };

export function DashboardKpis({ theme, kpis }: Props) {
  const items: KpiItem[] = [
    {
      id: "cotizaciones-pendientes",
      icono: "document-text-outline",
      color: COLOR_ALERTA,
      valor: String(kpis.cotizacionesPendientes),
      label: "Cotizaciones pendientes",
      detalle: "Esperan respuesta del cliente",
    },
    {
      id: "ingresos-mes",
      icono: "cash-outline",
      color: COLOR_LIBRE,
      valor: formatBs(kpis.ingresosMes),
      label: "Ingresos del mes",
      detalle: "Cobros confirmados este mes",
    },
    {
      id: "impresoras-en-uso",
      icono: "flash-outline",
      color: COLOR_OCUPADA,
      valor: `${kpis.impresorasEnUso}/${kpis.impresorasTotal}`,
      label: "Impresoras imprimiendo",
      detalle: "En producción ahora mismo",
    },
  ];

  return (
    <KpiCarousel
      theme={theme}
      items={items}
      variante="detallada"
      sangrado={16}
    />
  );
}
