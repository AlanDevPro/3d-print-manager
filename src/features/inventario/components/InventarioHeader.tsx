// src/features/inventario/components/InventarioHeader.tsx
import { KpiCard } from "@/components/ui/KpiCard";
import {
  COLOR_ALERTA,
  COLOR_DANGER,
  COLOR_INFO,
  COLOR_OK,
} from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type {
  Filamento,
  FiltroEstadoPieza,
  FiltroStockPieza,
  Impresora,
  SubPestanaInventario,
} from "../types";
import {
  OPCIONES_ESTADO_PIEZA,
  OPCIONES_STOCK_PIEZA,
  type OpcionFiltro,
} from "../utils/piezasFiltros";
import { FiltroSelectorModal } from "./FiltroSelectorModal";
import { TabBtn } from "./TabBtn";

type Props = {
  theme: any;
  tab: SubPestanaInventario;
  onCambiarTab: (tab: SubPestanaInventario) => void;
  totalFilamentos: number;
  totalImpresoras: number;
  filamentosBajoStock: Filamento[];
  impresorasLista?: Impresora[];

  // Handlers de creación
  onAgregarFilamento?: () => void;
  onAgregarImpresora?: () => void;
  onAgregarPieza?: () => void;

  // Modales / Handlers al presionar Cards de Alerta
  onSelectFilamento?: (filamento: Filamento) => void;
  onSelectImpresora?: (impresora: Impresora) => void;

  // Filtros y Búsqueda (Filamentos e Impresoras)
  busqueda: string;
  onCambiarBusqueda: (texto: string) => void;

  // Filtros Filamento
  filtroTipo: string;
  onCambiarFiltroTipo: (tipo: string) => void;
  tiposDisponibles: string[];
  filtroMarcaFilamento: string;
  onCambiarFiltroMarcaFilamento: (marca: string) => void;
  marcasFilamentoDisponibles: string[];

  // Filtros Impresora
  filtroMarcaImpresora: string;
  onCambiarFiltroMarcaImpresora: (marca: string) => void;
  marcasImpresoraDisponibles: string[];
  filtroModeloImpresora: string;
  onCambiarFiltroModeloImpresora: (modelo: string) => void;
  modelosImpresoraDisponibles: string[];

  // Filtros y Búsqueda (Piezas)
  busquedaPiezas?: string;
  onCambiarBusquedaPiezas?: (texto: string) => void;
  filtroEstadoPieza?: FiltroEstadoPieza;
  onCambiarFiltroEstadoPieza?: (estado: FiltroEstadoPieza) => void;
  filtroStockPieza?: FiltroStockPieza;
  onCambiarFiltroStockPieza?: (stock: FiltroStockPieza) => void;

  impresorasRequierenMantenimiento?: number;
};

// Función auxiliar para formatear tiempo de impresión
const formatearHorasYMinutos = (horasTotales: number) => {
  const hrs = Math.floor(horasTotales);
  const min = Math.round((horasTotales - hrs) * 60);
  return `${hrs}h ${min}m`;
};

// Transformador profesional tipado con OpcionFiltro
const transformarOpciones = (opciones: string[]): OpcionFiltro<string>[] => [
  { etiqueta: "Todos", valor: "" },
  ...opciones.map((op) => ({ etiqueta: op, valor: op })),
];

export function InventarioHeader({
  theme,
  tab,
  onCambiarTab,
  totalFilamentos,
  totalImpresoras,
  filamentosBajoStock,
  impresorasLista = [],
  onAgregarFilamento,
  onAgregarImpresora,
  onAgregarPieza,
  onSelectFilamento,
  onSelectImpresora,
  busqueda,
  onCambiarBusqueda,
  filtroTipo,
  onCambiarFiltroTipo,
  tiposDisponibles,
  filtroMarcaFilamento,
  onCambiarFiltroMarcaFilamento,
  marcasFilamentoDisponibles,
  filtroMarcaImpresora,
  onCambiarFiltroMarcaImpresora,
  marcasImpresoraDisponibles,
  filtroModeloImpresora,
  onCambiarFiltroModeloImpresora,
  modelosImpresoraDisponibles,
  busquedaPiezas = "",
  onCambiarBusquedaPiezas = () => {},
  filtroEstadoPieza = "todos",
  onCambiarFiltroEstadoPieza = () => {},
  filtroStockPieza = "todos",
  onCambiarFiltroStockPieza = () => {},
}: Props) {
  // Estado único para controlar qué modal de filamentos/impresoras está abierto
  const [modalVisible, setModalVisible] = useState<
    | "tipoFilamento"
    | "marcaFilamento"
    | "marcaImpresora"
    | "modeloImpresora"
    | null
  >(null);

  // Estados para modales de piezas en stock
  const [modalEstadoPieza, setModalEstadoPieza] = useState(false);
  const [modalStockPieza, setModalStockPieza] = useState(false);

  const estadoPiezaActivo = filtroEstadoPieza !== "todos";
  const stockPiezaActivo = filtroStockPieza !== "todos";

  // Filtrar impresoras que están a 24 horas o menos de vencer su vida útil
  const impresorasConAlerta = impresorasLista.filter((imp) => {
    const horasParaMantenimiento = imp.vidaUtilHoras - imp.horasUsoTotal;
    return horasParaMantenimiento <= 24;
  });

  return (
    <View style={styles.container}>
      {/* 1. TÍTULO Y KPI */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Inventario
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {totalFilamentos} filamentos · {totalImpresoras} impresoras
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.kpiScroll}
      >
        <KpiCard
          theme={theme}
          icono="layers-outline"
          iconColor={COLOR_INFO}
          valor={String(totalFilamentos)}
          label="Filamentos registrados"
        />
        <KpiCard
          theme={theme}
          icono="print-outline"
          iconColor={COLOR_OK}
          valor={String(totalImpresoras)}
          label="Impresoras registradas"
        />
        <KpiCard
          theme={theme}
          icono="warning-outline"
          iconColor={COLOR_DANGER}
          valor={String(filamentosBajoStock.length)}
          label="Rollos con bajo stock"
        />
      </ScrollView>

      {/* 2. PESTAÑAS PRINCIPALES */}
      <View style={[styles.tabsRow, { backgroundColor: theme.bgSecondary }]}>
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

      {/* 3. CONTROLES: BUSCADOR + FILTROS + BOTÓN AGREGAR */}
      <View style={styles.seccionControles}>
        <View style={styles.filaBusquedaYFiltros}>
          {/* ================= PESTAÑA FILAMENTOS ================= */}
          {tab === "filamentos" && (
            <>
              <View
                style={[
                  styles.inputBusquedaContainer,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border + "40",
                  },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={theme.textSecondary}
                />
                <TextInput
                  style={[styles.inputBusqueda, { color: theme.textPrimary }]}
                  placeholder="Buscar por color, marca..."
                  placeholderTextColor={theme.textSecondary + "80"}
                  value={busqueda}
                  onChangeText={onCambiarBusqueda}
                />
                {busqueda.length > 0 && (
                  <TouchableOpacity onPress={() => onCambiarBusqueda("")}>
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.contenedorIconosFiltro}>
                {/* Filtro Material */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    filtroTipo !== "" && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalVisible("tipoFilamento")}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="layers-outline"
                    size={18}
                    color={filtroTipo ? theme.primary : theme.textSecondary}
                  />
                  {filtroTipo !== "" && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Filtro Marca */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    filtroMarcaFilamento !== "" && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalVisible("marcaFilamento")}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="pricetag-outline"
                    size={18}
                    color={
                      filtroMarcaFilamento ? theme.primary : theme.textSecondary
                    }
                  />
                  {filtroMarcaFilamento !== "" && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Botón Agregar Filamento */}
                {onAgregarFilamento && (
                  <TouchableOpacity
                    style={[
                      styles.btnAgregarIcono,
                      { backgroundColor: theme.primary },
                    ]}
                    activeOpacity={0.8}
                    onPress={onAgregarFilamento}
                  >
                    <Ionicons
                      name="add"
                      size={14}
                      color="#FFFFFF"
                      style={{ marginRight: -2 }}
                    />
                    <Ionicons name="disc-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}

          {/* ================= PESTAÑA IMPRESORAS ================= */}
          {tab === "impresoras" && (
            <>
              <View
                style={[
                  styles.inputBusquedaContainer,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border + "40",
                  },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={theme.textSecondary}
                />
                <TextInput
                  style={[styles.inputBusqueda, { color: theme.textPrimary }]}
                  placeholder="Buscar por marca, modelo..."
                  placeholderTextColor={theme.textSecondary + "80"}
                  value={busqueda}
                  onChangeText={onCambiarBusqueda}
                />
                {busqueda.length > 0 && (
                  <TouchableOpacity onPress={() => onCambiarBusqueda("")}>
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.contenedorIconosFiltro}>
                {/* Filtro Marca */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    filtroMarcaImpresora !== "" && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalVisible("marcaImpresora")}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="business-outline"
                    size={18}
                    color={
                      filtroMarcaImpresora ? theme.primary : theme.textSecondary
                    }
                  />
                  {filtroMarcaImpresora !== "" && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Filtro Modelo */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    filtroModeloImpresora !== "" && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalVisible("modeloImpresora")}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="hardware-chip-outline"
                    size={18}
                    color={
                      filtroModeloImpresora
                        ? theme.primary
                        : theme.textSecondary
                    }
                  />
                  {filtroModeloImpresora !== "" && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Botón Agregar Impresora */}
                {onAgregarImpresora && (
                  <TouchableOpacity
                    style={[
                      styles.btnAgregarIcono,
                      { backgroundColor: theme.primary },
                    ]}
                    activeOpacity={0.8}
                    onPress={onAgregarImpresora}
                  >
                    <Ionicons
                      name="add"
                      size={14}
                      color="#FFFFFF"
                      style={{ marginRight: -2 }}
                    />
                    <Ionicons name="print-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}

          {/* ================= PESTAÑA PIEZAS EN STOCK ================= */}
          {tab === "piezas" && (
            <>
              <View
                style={[
                  styles.inputBusquedaContainer,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border + "40",
                  },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={theme.textSecondary}
                />
                <TextInput
                  style={[styles.inputBusqueda, { color: theme.textPrimary }]}
                  placeholder="Buscar pieza o cliente..."
                  placeholderTextColor={theme.textSecondary + "80"}
                  value={busquedaPiezas}
                  onChangeText={onCambiarBusquedaPiezas}
                  autoCorrect={false}
                />
                {busquedaPiezas.length > 0 && (
                  <TouchableOpacity onPress={() => onCambiarBusquedaPiezas("")}>
                    <Ionicons
                      name="close-circle"
                      size={16}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.contenedorIconosFiltro}>
                {/* Filtro por Asignación (Estado) */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    estadoPiezaActivo && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalEstadoPieza(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="funnel-outline"
                    size={18}
                    color={
                      estadoPiezaActivo ? theme.primary : theme.textSecondary
                    }
                  />
                  {estadoPiezaActivo && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Filtro por Stock */}
                <TouchableOpacity
                  style={[
                    styles.btnIconoFiltro,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border + "40",
                    },
                    stockPiezaActivo && {
                      borderColor: theme.primary,
                      backgroundColor: theme.primary + "15",
                    },
                  ]}
                  onPress={() => setModalStockPieza(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="layers-outline"
                    size={18}
                    color={
                      stockPiezaActivo ? theme.primary : theme.textSecondary
                    }
                  />
                  {stockPiezaActivo && (
                    <View
                      style={[
                        styles.dotIndicador,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>

                {/* Botón Agregar Pieza */}
                {onAgregarPieza && (
                  <TouchableOpacity
                    style={[
                      styles.btnAgregarIcono,
                      { backgroundColor: theme.primary },
                    ]}
                    activeOpacity={0.8}
                    onPress={onAgregarPieza}
                  >
                    <Ionicons
                      name="add"
                      size={14}
                      color="#FFFFFF"
                      style={{ marginRight: -2 }}
                    />
                    <Ionicons name="cube-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </View>
      </View>

      {/* 4. CARDS DE ALERTAS (FILAMENTOS / IMPRESORAS) */}
      {tab === "filamentos" && filamentosBajoStock.length > 0 && (
        <View style={styles.alertaSeccionContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardsScrollHorizontal}
          >
            {filamentosBajoStock.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[
                  styles.cardAlerta2Col,
                  {
                    backgroundColor: COLOR_DANGER + "0D",
                    borderColor: COLOR_DANGER + "35",
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => onSelectFilamento && onSelectFilamento(f)}
              >
                <View style={styles.columnaIcono}>
                  <View
                    style={[
                      styles.circuloIcono2Col,
                      { backgroundColor: COLOR_DANGER + "20" },
                    ]}
                  >
                    <Ionicons
                      name="alert-circle"
                      size={22}
                      color={COLOR_DANGER}
                    />
                  </View>
                </View>
                <View style={styles.columnaDatos}>
                  <Text
                    style={[
                      styles.cardAlertaTitulo,
                      { color: theme.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {f.tipo}{" "}
                    <Text
                      style={{ color: theme.textSecondary, fontWeight: "500" }}
                    >
                      · {f.color}
                    </Text>
                  </Text>
                  <Text
                    style={[styles.cardAlertaMedida, { color: COLOR_DANGER }]}
                  >
                    {f.stockGramos}g{" "}
                    <Text
                      style={[
                        styles.cardAlertaTotal,
                        { color: theme.textSecondary },
                      ]}
                    >
                      / {f.umbralBajoStock}g
                    </Text>
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {tab === "impresoras" && impresorasConAlerta.length > 0 && (
        <View style={styles.alertaSeccionContainer}>
          <View style={styles.alertaHeader}>
            <Ionicons name="build-outline" size={16} color={COLOR_ALERTA} />
            <Text style={[styles.alertaTituloHeader, { color: COLOR_ALERTA }]}>
              Impresoras Próximas a Mantenimiento (≤ 24h Restantes)
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardsScrollHorizontal}
          >
            {impresorasConAlerta.map((imp) => (
              <TouchableOpacity
                key={imp.id}
                style={[
                  styles.cardAlerta2Col,
                  {
                    backgroundColor: COLOR_ALERTA + "12",
                    borderColor: COLOR_ALERTA + "40",
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => onSelectImpresora && onSelectImpresora(imp)}
              >
                <View style={styles.columnaIcono}>
                  <View
                    style={[
                      styles.circuloIcono2Col,
                      { backgroundColor: COLOR_ALERTA + "25" },
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={22}
                      color={COLOR_ALERTA}
                    />
                  </View>
                </View>
                <View style={styles.columnaDatos}>
                  <Text
                    style={[
                      styles.cardAlertaTitulo,
                      { color: theme.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {imp.marca}{" "}
                    <Text
                      style={{ color: theme.textSecondary, fontWeight: "500" }}
                    >
                      · {imp.modelo}
                    </Text>
                  </Text>
                  <Text
                    style={[
                      styles.cardAlertaMedida,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {formatearHorasYMinutos(imp.horasUsoTotal)}{" "}
                    <Text
                      style={[
                        styles.cardAlertaTotal,
                        { color: theme.textSecondary },
                      ]}
                    >
                      / {imp.vidaUtilHoras} hrs
                    </Text>
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* 5. MODALES UNIFICADOS (REUTILIZANDO FiltroSelectorModal) */}
      
      {/* Modales de Filamentos e Impresoras */}
      <FiltroSelectorModal
        visible={modalVisible === "tipoFilamento"}
        theme={theme}
        titulo="Seleccionar Material"
        opciones={transformarOpciones(tiposDisponibles)}
        valor={filtroTipo}
        onSeleccionar={(val) => {
          onCambiarFiltroTipo(val);
          setModalVisible(null);
        }}
        onClose={() => setModalVisible(null)}
      />

      <FiltroSelectorModal
        visible={modalVisible === "marcaFilamento"}
        theme={theme}
        titulo="Seleccionar Marca de Filamento"
        opciones={transformarOpciones(marcasFilamentoDisponibles)}
        valor={filtroMarcaFilamento}
        onSeleccionar={(val) => {
          onCambiarFiltroMarcaFilamento(val);
          setModalVisible(null);
        }}
        onClose={() => setModalVisible(null)}
      />

      <FiltroSelectorModal
        visible={modalVisible === "marcaImpresora"}
        theme={theme}
        titulo="Seleccionar Marca de Impresora"
        opciones={transformarOpciones(marcasImpresoraDisponibles)}
        valor={filtroMarcaImpresora}
        onSeleccionar={(val) => {
          onCambiarFiltroMarcaImpresora(val);
          setModalVisible(null);
        }}
        onClose={() => setModalVisible(null)}
      />

      <FiltroSelectorModal
        visible={modalVisible === "modeloImpresora"}
        theme={theme}
        titulo="Seleccionar Modelo de Impresora"
        opciones={transformarOpciones(modelosImpresoraDisponibles)}
        valor={filtroModeloImpresora}
        onSeleccionar={(val) => {
          onCambiarFiltroModeloImpresora(val);
          setModalVisible(null);
        }}
        onClose={() => setModalVisible(null)}
      />

      {/* Modales de Piezas */}
      <FiltroSelectorModal
        visible={modalEstadoPieza}
        theme={theme}
        titulo="Filtrar por asignación"
        opciones={OPCIONES_ESTADO_PIEZA}
        valor={filtroEstadoPieza}
        onSeleccionar={onCambiarFiltroEstadoPieza}
        onClose={() => setModalEstadoPieza(false)}
      />

      <FiltroSelectorModal
        visible={modalStockPieza}
        theme={theme}
        titulo="Filtrar por stock"
        opciones={OPCIONES_STOCK_PIEZA}
        valor={filtroStockPieza}
        onSeleccionar={onCambiarFiltroStockPieza}
        onClose={() => setModalStockPieza(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 4 },
  header: { paddingHorizontal: 16, paddingTop: 8, gap: 2 },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 12 },
  kpiScroll: { gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
  tabsRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  seccionControles: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  filaBusquedaYFiltros: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  inputBusquedaContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  inputBusqueda: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  contenedorIconosFiltro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  btnIconoFiltro: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  dotIndicador: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  btnAgregarIcono: {
    width: 42,
    height: 42,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  alertaSeccionContainer: {
    marginBottom: 12,
  },
  alertaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  alertaTituloHeader: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  cardsScrollHorizontal: {
    paddingHorizontal: 16,
    gap: 10,
  },
  cardAlerta2Col: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    width: 210,
    gap: 12,
  },
  columnaIcono: {
    justifyContent: "center",
    alignItems: "center",
  },
  circuloIcono2Col: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  columnaDatos: {
    flex: 1,
    justifyContent: "center",
  },
  cardAlertaTitulo: {
    fontSize: 13,
    fontWeight: "700",
  },
  cardAlertaMedida: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  cardAlertaTotal: {
    fontSize: 11,
    fontWeight: "400",
  },
});