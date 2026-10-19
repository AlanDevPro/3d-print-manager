import type { FiltroEstadoPieza, FiltroStockPieza, PiezaStock } from "../types";

export type OpcionFiltro<T extends string> = { valor: T; etiqueta: string };

export const OPCIONES_ESTADO_PIEZA: OpcionFiltro<FiltroEstadoPieza>[] = [
  { valor: "todos", etiqueta: "Todas" },
  { valor: "sin_asignar", etiqueta: "Sin asignar" },
  { valor: "asignada", etiqueta: "Asignadas" },
];

export const OPCIONES_STOCK_PIEZA: OpcionFiltro<FiltroStockPieza>[] = [
  { valor: "todos", etiqueta: "Todo el stock" },
  { valor: "bajo", etiqueta: "Bajo stock" },
  { valor: "disponible", etiqueta: "Stock disponible" },
];

export function filtrarPiezas(
  piezas: PiezaStock[],
  opciones: {
    busqueda: string;
    estado: FiltroEstadoPieza;
    stock: FiltroStockPieza;
  },
): PiezaStock[] {
  const q = opciones.busqueda.trim().toLowerCase();

  return piezas.filter((p) => {
    const coincideBusqueda =
      !q ||
      p.nombre.toLowerCase().includes(q) ||
      (p.cliente ?? "").toLowerCase().includes(q);

    const coincideEstado =
      opciones.estado === "todos" ||
      (opciones.estado === "asignada" ? p.asignada : !p.asignada);

    const coincideStock =
      opciones.stock === "todos" ||
      (opciones.stock === "bajo" ? p.bajoStock : !p.bajoStock);

    return coincideBusqueda && coincideEstado && coincideStock;
  });
}
