// Buscador + filtros + botón agregar de la pestaña activa, con sus modales de selección.
import {
  SearchToolbar,
  type ToolbarFiltro,
} from "@/components/ui/SearchToolbar";
import type { AppTheme } from "@/components/ui/types";
import React, { useMemo, useState } from "react";
import type {
  FiltroEstadoPieza,
  FiltroStockPieza,
  SubPestanaInventario,
} from "../types";
import {
  OPCIONES_ESTADO_PIEZA,
  OPCIONES_STOCK_PIEZA,
  type OpcionFiltro,
} from "../utils/piezasFiltros";
import { FiltroSelectorModal } from "./FiltroSelectorModal";

export type InventarioToolbarProps = {
  theme: AppTheme;
  tab: SubPestanaInventario;

  onAgregarFilamento?: () => void;
  onAgregarImpresora?: () => void;
  onAgregarPieza?: () => void;

  // Filamentos e impresoras
  busqueda: string;
  onCambiarBusqueda: (texto: string) => void;

  filtroTipo: string;
  onCambiarFiltroTipo: (tipo: string) => void;
  tiposDisponibles: string[];
  filtroMarcaFilamento: string;
  onCambiarFiltroMarcaFilamento: (marca: string) => void;
  marcasFilamentoDisponibles: string[];

  filtroMarcaImpresora: string;
  onCambiarFiltroMarcaImpresora: (marca: string) => void;
  marcasImpresoraDisponibles: string[];
  filtroModeloImpresora: string;
  onCambiarFiltroModeloImpresora: (modelo: string) => void;
  modelosImpresoraDisponibles: string[];

  // Piezas
  busquedaPiezas?: string;
  onCambiarBusquedaPiezas?: (texto: string) => void;
  filtroEstadoPieza?: FiltroEstadoPieza;
  onCambiarFiltroEstadoPieza?: (estado: FiltroEstadoPieza) => void;
  filtroStockPieza?: FiltroStockPieza;
  onCambiarFiltroStockPieza?: (stock: FiltroStockPieza) => void;
};

type ClaveSelector =
  | "tipoFilamento"
  | "marcaFilamento"
  | "marcaImpresora"
  | "modeloImpresora"
  | "estadoPieza"
  | "stockPieza";

type SelectorConfig = {
  titulo: string;
  opciones: OpcionFiltro<string>[];
  valor: string;
  onCambiar: (valor: string) => void;
};

const aOpciones = (lista: string[]): OpcionFiltro<string>[] => [
  { etiqueta: "Todos", valor: "" },
  ...lista.map((op) => ({ etiqueta: op, valor: op })),
];

function adaptarTemaModal(theme: AppTheme) {
  const raw = theme as unknown as Record<string, unknown>;
  const pick = (key: string, fallback: string): string =>
    typeof raw[key] === "string" ? (raw[key] as string) : fallback;

  const baseSurface = theme.bgSurface ?? theme.bgPrimary;

  return {
    bgPrimary: pick("bgPrimary", theme.bgPrimary),
    bgSurface: pick("bgSurface", baseSurface),
    bgSecondary: pick("bgSecondary", baseSurface),
    textPrimary: pick("textPrimary", theme.textPrimary),
    textSecondary: pick("textSecondary", theme.textSecondary),
    textMuted: pick("textMuted", theme.textSecondary),
    border: pick("border", theme.border),
    borderLight: pick("borderLight", theme.border),
    primary: pick("primary", theme.primary),
    primaryLight: pick("primaryLight", `${theme.primary}20`),
    danger: pick("danger", "#EF4444"),
    dangerLight: pick("dangerLight", "#FEE2E2"),
    modalOverlay: pick("modalOverlay", "rgba(0,0,0,0.5)"),
    inputBg: pick("inputBg", baseSurface),
  };
}

export function InventarioToolbar(props: InventarioToolbarProps) {
  const {
    theme,
    tab,
    busqueda,
    onCambiarBusqueda,
    busquedaPiezas = "",
    onCambiarBusquedaPiezas = () => {},
    filtroEstadoPieza = "todos",
    onCambiarFiltroEstadoPieza = () => {},
    filtroStockPieza = "todos",
    onCambiarFiltroStockPieza = () => {},
  } = props;

  const [abierto, setAbierto] = useState<ClaveSelector | null>(null);
  const temaModal = useMemo(() => adaptarTemaModal(theme), [theme]);

  const selectores: Record<ClaveSelector, SelectorConfig> = {
    tipoFilamento: {
      titulo: "Seleccionar Material",
      opciones: aOpciones(props.tiposDisponibles),
      valor: props.filtroTipo,
      onCambiar: props.onCambiarFiltroTipo,
    },
    marcaFilamento: {
      titulo: "Seleccionar Marca de Filamento",
      opciones: aOpciones(props.marcasFilamentoDisponibles),
      valor: props.filtroMarcaFilamento,
      onCambiar: props.onCambiarFiltroMarcaFilamento,
    },
    marcaImpresora: {
      titulo: "Seleccionar Marca de Impresora",
      opciones: aOpciones(props.marcasImpresoraDisponibles),
      valor: props.filtroMarcaImpresora,
      onCambiar: props.onCambiarFiltroMarcaImpresora,
    },
    modeloImpresora: {
      titulo: "Seleccionar Modelo de Impresora",
      opciones: aOpciones(props.modelosImpresoraDisponibles),
      valor: props.filtroModeloImpresora,
      onCambiar: props.onCambiarFiltroModeloImpresora,
    },
    estadoPieza: {
      titulo: "Filtrar por asignación",
      opciones: OPCIONES_ESTADO_PIEZA as OpcionFiltro<string>[],
      valor: filtroEstadoPieza,
      onCambiar: (v) => onCambiarFiltroEstadoPieza(v as FiltroEstadoPieza),
    },
    stockPieza: {
      titulo: "Filtrar por stock",
      opciones: OPCIONES_STOCK_PIEZA as OpcionFiltro<string>[],
      valor: filtroStockPieza,
      onCambiar: (v) => onCambiarFiltroStockPieza(v as FiltroStockPieza),
    },
  };

  const filtro = (
    clave: ClaveSelector,
    icono: ToolbarFiltro["icono"],
  ): ToolbarFiltro => {
    const valor = selectores[clave].valor;
    return {
      id: clave,
      icono,
      activo: valor !== "" && valor !== "todos",
      onPress: () => setAbierto(clave),
    };
  };

  const agregar = (
    handler: (() => void) | undefined,
    icono: ToolbarFiltro["icono"],
  ) => (handler ? { icono, onPress: handler } : undefined);

  const config =
    tab === "filamentos"
      ? {
          placeholder: "Buscar por color, marca...",
          busqueda,
          onCambiar: onCambiarBusqueda,
          filtros: [
            filtro("tipoFilamento", "layers-outline"),
            filtro("marcaFilamento", "pricetag-outline"),
          ],
          agregar: agregar(props.onAgregarFilamento, "disc-outline"),
        }
      : tab === "impresoras"
        ? {
            placeholder: "Buscar por marca, modelo...",
            busqueda,
            onCambiar: onCambiarBusqueda,
            filtros: [
              filtro("marcaImpresora", "business-outline"),
              filtro("modeloImpresora", "hardware-chip-outline"),
            ],
            agregar: agregar(props.onAgregarImpresora, "print-outline"),
          }
        : {
            placeholder: "Buscar pieza o cliente...",
            busqueda: busquedaPiezas,
            onCambiar: onCambiarBusquedaPiezas,
            filtros: [
              filtro("estadoPieza", "funnel-outline"),
              filtro("stockPieza", "layers-outline"),
            ],
            agregar: agregar(props.onAgregarPieza, "cube-outline"),
          };

  return (
    <>
      <SearchToolbar
        theme={theme}
        busqueda={config.busqueda}
        onCambiarBusqueda={config.onCambiar}
        placeholder={config.placeholder}
        filtros={config.filtros}
        agregar={config.agregar}
      />

      {(Object.keys(selectores) as ClaveSelector[]).map((clave) => {
        const s = selectores[clave];
        return (
          <FiltroSelectorModal
            key={clave}
            visible={abierto === clave}
            theme={temaModal as any}
            titulo={s.titulo}
            opciones={s.opciones}
            valor={s.valor}
            onSeleccionar={(val: string) => {
              s.onCambiar(val);
              setAbierto(null);
            }}
            onClose={() => setAbierto(null)}
          />
        );
      })}
    </>
  );
}
