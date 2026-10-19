import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { PiezaStock } from "../types";
import { formatearFecha, formatearMoneda } from "../utils/formatters";
import {
  formatearGramos,
  formatearTiempo,
  nombreImpresora,
  nombreMaterial,
} from "../utils/piezaFormat";
import { paleta, type AppTheme } from "../utils/paleta";
import { PiezaImagen } from "./PiezaImagen";

type Props = {
  pieza: PiezaStock | null;
  theme: AppTheme;
  onClose: () => void;
  onCotizarDeNuevo?: (pieza: PiezaStock) => void;
};

type Colores = ReturnType<typeof paleta>;

function Tile({
  c,
  icono,
  etiqueta,
  valor,
  colorValor,
}: {
  c: Colores;
  icono: keyof typeof Ionicons.glyphMap;
  etiqueta: string;
  valor: string;
  colorValor?: string;
}) {
  return (
    <View style={[styles.tile, { backgroundColor: c.fondo, borderColor: c.borde }]}>
      <Ionicons name={icono} size={18} color={colorValor ?? c.textoSecundario} />
      <Text style={[styles.tileEtiqueta, { color: c.textoSecundario }]}>
        {etiqueta}
      </Text>
      <Text style={[styles.tileValor, { color: colorValor ?? c.texto }]}>
        {valor}
      </Text>
    </View>
  );
}

function Fila({
  c,
  etiqueta,
  valor,
}: {
  c: Colores;
  etiqueta: string;
  valor: string;
}) {
  return (
    <View style={styles.fila}>
      <Text style={[styles.etiqueta, { color: c.textoSecundario }]}>
        {etiqueta}
      </Text>
      <Text style={[styles.valor, { color: c.texto }]}>{valor}</Text>
    </View>
  );
}

function Seccion({
  c,
  titulo,
  children,
}: {
  c: Colores;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.seccion}>
      <Text style={[styles.seccionTitulo, { color: c.textoSecundario }]}>
        {titulo.toUpperCase()}
      </Text>
      <View style={[styles.seccionCaja, { borderColor: c.borde }]}>
        {children}
      </View>
    </View>
  );
}

export function DetallePiezaModal({
  pieza,
  theme,
  onClose,
  onCotizarDeNuevo,
}: Props) {
  const c = paleta(theme);

  const ganancia = pieza ? pieza.precioVenta - pieza.costoEstimado : 0;
  const margenPct =
    pieza && pieza.costoEstimado > 0
      ? (ganancia / pieza.costoEstimado) * 100
      : null;
  const colorStock = pieza?.bajoStock ? c.peligro : c.exito;

  return (
    <Modal
      visible={!!pieza}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: c.superficie }]}
          onPress={() => {}}
        >
          {pieza && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.cabecera}>
                <Text style={[styles.titulo, { color: c.texto }]}>
                  {pieza.nombre}
                </Text>
                <Pressable onPress={onClose} hitSlop={10}>
                  <Ionicons name="close" size={24} color={c.texto} />
                </Pressable>
              </View>

              <View style={styles.heroWrap}>
                <PiezaImagen theme={theme} pieza={pieza} aspectRatio={1.5} />
              </View>

              <View style={styles.chipsFila}>
                <View style={[styles.chip, { backgroundColor: c.fondo }]}>
                  <View
                    style={[
                      styles.chipPunto,
                      {
                        backgroundColor:
                          pieza.categoriaColor ?? c.textoSecundario,
                      },
                    ]}
                  />
                  <Text style={[styles.chipTexto, { color: c.texto }]}>
                    {pieza.categoriaNombre ?? "Sin categoría"}
                  </Text>
                </View>
                <View
                  style={[styles.chip, { backgroundColor: colorStock + "22" }]}
                >
                  <View
                    style={[styles.chipPunto, { backgroundColor: colorStock }]}
                  />
                  <Text style={[styles.chipTexto, { color: colorStock }]}>
                    {pieza.bajoStock
                      ? `Bajo stock · ${pieza.cantidad} uds.`
                      : `${pieza.cantidad} en stock`}
                  </Text>
                </View>
              </View>

              <View style={styles.grid}>
                <Tile
                  c={c}
                  icono="time-outline"
                  etiqueta="Tiempo de impresión"
                  valor={formatearTiempo(pieza.tiempoImpresionHoras)}
                />
                <Tile
                  c={c}
                  icono="layers-outline"
                  etiqueta="Peso de filamento"
                  valor={formatearGramos(pieza.pesoGramos)}
                />
                <Tile
                  c={c}
                  icono="wallet-outline"
                  etiqueta="Costo estimado (c/u)"
                  valor={formatearMoneda(pieza.costoEstimado)}
                />
                <Tile
                  c={c}
                  icono="pricetag-outline"
                  etiqueta="Precio de venta (c/u)"
                  valor={formatearMoneda(pieza.precioVenta)}
                  colorValor={c.primario}
                />
              </View>

              <Seccion c={c} titulo="Rentabilidad">
                <Fila
                  c={c}
                  etiqueta="Ganancia por unidad"
                  valor={formatearMoneda(ganancia)}
                />
                <Fila
                  c={c}
                  etiqueta="Margen sobre costo"
                  valor={margenPct != null ? `${margenPct.toFixed(0)} %` : "—"}
                />
                <Fila
                  c={c}
                  etiqueta="Valor total en stock"
                  valor={formatearMoneda(pieza.precioVenta * pieza.cantidad)}
                />
              </Seccion>

              <Seccion c={c} titulo="Producción">
                <Fila
                  c={c}
                  etiqueta="Impresora"
                  valor={nombreImpresora(
                    pieza.impresoraMarca,
                    pieza.impresoraModelo,
                  )}
                />
                <Fila
                  c={c}
                  etiqueta="Material"
                  valor={nombreMaterial(
                    pieza.materialTipo,
                    pieza.materialColor,
                    pieza.materialMarca,
                  )}
                />
                <Fila
                  c={c}
                  etiqueta="Última impresión"
                  valor={formatearFecha(pieza.fechaImpresion)}
                />
              </Seccion>

              <Seccion c={c} titulo="Inventario">
                <Fila
                  c={c}
                  etiqueta="Cantidad disponible"
                  valor={`${pieza.cantidad}`}
                />
                <Fila
                  c={c}
                  etiqueta="Alerta de bajo stock desde"
                  valor={`${pieza.umbralStockBajo} uds.`}
                />
                <Fila
                  c={c}
                  etiqueta="Registrada"
                  valor={formatearFecha(pieza.creadoEn)}
                />
              </Seccion>

              {pieza.notas ? (
                <Seccion c={c} titulo="Notas">
                  <Text style={[styles.notas, { color: c.texto }]}>
                    {pieza.notas}
                  </Text>
                </Seccion>
              ) : null}

              {onCotizarDeNuevo && (
                <Pressable
                  onPress={() => onCotizarDeNuevo(pieza)}
                  style={[styles.boton, { backgroundColor: c.primario }]}
                >
                  <Ionicons
                    name="print-outline"
                    size={18}
                    color={c.textoSobrePrimario}
                  />
                  <Text
                    style={[styles.botonTexto, { color: c.textoSobrePrimario }]}
                  >
                    Cotizar / imprimir de nuevo
                  </Text>
                </Pressable>
              )}

              <Pressable onPress={onClose} style={styles.cerrar}>
                <Text style={[styles.cerrarTexto, { color: c.textoSecundario }]}>
                  Cerrar
                </Text>
              </Pressable>
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "90%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  cabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  titulo: { flex: 1, fontSize: 20, fontWeight: "800" },
  heroWrap: { borderRadius: 16, overflow: "hidden" },
  chipsFila: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipPunto: { width: 8, height: 8, borderRadius: 4 },
  chipTexto: { fontSize: 12, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  tile: {
    width: "48%",
    flexGrow: 1,
    gap: 4,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  tileEtiqueta: { fontSize: 11, fontWeight: "600", marginTop: 2 },
  tileValor: { fontSize: 17, fontWeight: "800" },
  seccion: { marginTop: 16 },
  seccionTitulo: { fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
  seccionCaja: {
    marginTop: 6,
    padding: 12,
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  fila: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  etiqueta: { fontSize: 13 },
  valor: { fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  notas: { fontSize: 13, lineHeight: 19 },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    marginTop: 20,
  },
  botonTexto: { fontSize: 15, fontWeight: "800" },
  cerrar: { alignItems: "center", paddingVertical: 14, marginBottom: 8 },
  cerrarTexto: { fontSize: 14, fontWeight: "600" },
});