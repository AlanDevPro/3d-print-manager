import { KpiCarousel, type KpiItem } from "@/components/ui/kpi";
import type { AppTheme } from "@/components/ui/types";
import { COLOR_DANGER, COLOR_INFO, COLOR_OK } from "@/constants/colors";
import React from "react";

type Props = {
  theme: AppTheme;
  totalFilamentos: number;
  totalImpresoras: number;
  filamentosBajoStock: number;
};

export function InventarioKpis({
  theme,
  totalFilamentos,
  totalImpresoras,
  filamentosBajoStock,
}: Props) {
  const items: KpiItem[] = [
    {
      id: "filamentos",
      icono: "layers-outline",
      color: COLOR_INFO,
      valor: String(totalFilamentos),
      label: "Filamentos",
    },
    {
      id: "impresoras",
      icono: "print-outline",
      color: COLOR_OK,
      valor: String(totalImpresoras),
      label: "Impresoras",
    },
    {
      id: "bajo-stock",
      icono: "warning-outline",
      color: COLOR_DANGER,
      valor: String(filamentosBajoStock),
      label: "Bajo stock",
    },
  ];

  return (
    <KpiCarousel
      theme={theme}
      items={items}
      variante="compacta"
      paddingLateral={0}
    />
  );
}
