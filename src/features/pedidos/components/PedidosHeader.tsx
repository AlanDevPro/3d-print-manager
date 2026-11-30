// Todo lo que va arriba de la lista (ListHeaderComponent del FlatList).
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import type { AppTheme } from "@/components/ui/types";
import React from "react";
import { StyleSheet, View } from "react-native";
import { EstadoPedido, Pedido } from "../types";
import { FiltrosRow } from "./FiltrosRow";
import { PedidosKpis } from "./PedidosKpis";
import { UrgentesSection } from "./UrgentesSection";

interface PedidosHeaderProps {
  theme: AppTheme;
  totalPedidos: number;
  kpis: {
    activos: number;
    cobroPendiente: number;
    entregasHoy: number;
    vencidos: number;
  };
  pedidosUrgentes: Pedido[];
  onSeleccionarPedido: (pedido: Pedido) => void;
  busqueda: string;
  onCambiarBusqueda: (texto: string) => void;
  filtro: EstadoPedido | "todos";
  conteos: Record<string, number>;
  onCambiarFiltro: (filtro: EstadoPedido | "todos") => void;
}

export function PedidosHeader({
  theme,
  totalPedidos,
  kpis,
  pedidosUrgentes,
  onSeleccionarPedido,
  busqueda,
  onCambiarBusqueda,
  filtro,
  conteos,
  onCambiarFiltro,
}: PedidosHeaderProps) {
  return (
    <View style={styles.header}>
      <ScreenHeader
        theme={theme}
        icono="receipt-outline"
        titulo="Pedidos"
        etiqueta={`${totalPedidos} en total`}
        descripcion="Sigue cada trabajo: pago, impresión y entrega al cliente."
      />

      <PedidosKpis theme={theme} kpis={kpis} />

      <UrgentesSection
        theme={theme}
        pedidos={pedidosUrgentes}
        onSeleccionar={onSeleccionarPedido}
      />

      <View style={styles.buscador}>
        <SearchBar
          theme={theme}
          value={busqueda}
          onChangeText={onCambiarBusqueda}
          placeholder="Buscar por cliente, pieza o código..."
        />
      </View>

      <FiltrosRow
        theme={theme}
        filtro={filtro}
        conteos={conteos}
        onSeleccionar={onCambiarFiltro}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 8, gap: 14 },
  buscador: { flexDirection: "row" },
});
