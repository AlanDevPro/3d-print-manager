import { ScreenHeader } from "@/components/ui/ScreenHeader";
import React from "react";
import { StyleSheet, View } from "react-native";
import type { Filamento, Impresora, SubPestanaInventario } from "../types";
import { AlertasInventario } from "./AlertasInventario";
import { InventarioKpis } from "./InventarioKpis";
import {
  InventarioToolbar,
  type InventarioToolbarProps,
} from "./InventarioToolbar";
import { TabBtn } from "./TabBtn";

type Props = InventarioToolbarProps & {
  onCambiarTab: (tab: SubPestanaInventario) => void;
  totalFilamentos: number;
  totalImpresoras: number;
  filamentosBajoStock: Filamento[];
  impresorasLista?: Impresora[];
  onSelectFilamento?: (filamento: Filamento) => void;
  onSelectImpresora?: (impresora: Impresora) => void;
};

export function InventarioHeader({
  onCambiarTab,
  totalFilamentos,
  totalImpresoras,
  filamentosBajoStock,
  impresorasLista = [],
  onSelectFilamento,
  onSelectImpresora,
  ...toolbarProps
}: Props) {
  const { theme, tab } = toolbarProps;

  return (
    <View style={styles.container}>
      <ScreenHeader
        theme={theme}
        icono="cube-outline"
        titulo="Inventario"
        etiqueta={`${totalFilamentos + totalImpresoras} ítems`}
        descripcion="Controla tus filamentos, piezas en stock y la granja de impresoras."
      />

      <InventarioKpis
        theme={theme}
        totalFilamentos={totalFilamentos}
        totalImpresoras={totalImpresoras}
        filamentosBajoStock={filamentosBajoStock.length}
      />

      <View style={[styles.tabs, { backgroundColor: theme.bgSecondary }]}>
        <TabBtn
          label="Filamentos"
          icono="disc-outline"
          activo={tab === "filamentos"}
          theme={theme}
          onPress={() => onCambiarTab("filamentos")}
        />
        <TabBtn
          label="Piezas en Stock"
          icono="cube-outline"
          activo={tab === "piezas"}
          theme={theme}
          onPress={() => onCambiarTab("piezas")}
        />
        <TabBtn
          label="Impresoras"
          icono="print-outline"
          activo={tab === "impresoras"}
          theme={theme}
          onPress={() => onCambiarTab("impresoras")}
        />
      </View>

      <InventarioToolbar {...toolbarProps} />

      <AlertasInventario
        theme={theme}
        tab={tab}
        filamentosBajoStock={filamentosBajoStock}
        impresorasLista={impresorasLista}
        onSelectFilamento={onSelectFilamento}
        onSelectImpresora={onSelectImpresora}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 8, paddingBottom: 4, gap: 14 },
  tabs: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
  },
});
