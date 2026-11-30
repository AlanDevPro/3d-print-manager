import { KpiCarousel, type KpiItem } from "@/components/ui/kpi";
import type { AppTheme } from "@/components/ui/types";
import { COLOR_ALERTA, COLOR_DANGER, COLOR_INFO } from "@/constants/colors";
import React from "react";
import { formatBs } from "../utils/formato";

type Props = {
  theme: AppTheme;
  kpis: {
    activos: number;
    cobroPendiente: number;
    entregasHoy: number;
    vencidos: number;
  };
};

export function PedidosKpis({ theme, kpis }: Props) {
  const items: KpiItem[] = [
    {
      id: "activos",
      icono: "albums-outline",
      color: COLOR_INFO,
      valor: String(kpis.activos),
      label: "Activos",
    },
    {
      id: "por-cobrar",
      icono: "cash-outline",
      color: COLOR_ALERTA,
      valor: formatBs(kpis.cobroPendiente),
      label: "Por cobrar",
    },
    {
      id: "entregas-hoy",
      icono: "calendar-outline",
      color: COLOR_INFO,
      valor: String(kpis.entregasHoy),
      label: "Entregas hoy",
    },
    {
      id: "vencidos",
      icono: "flame-outline",
      color: COLOR_DANGER,
      valor: String(kpis.vencidos),
      label: "Vencidos",
    },
  ];

  return (
    <KpiCarousel theme={theme} items={items} variante="compacta" sangrado={0} />
  );
}
