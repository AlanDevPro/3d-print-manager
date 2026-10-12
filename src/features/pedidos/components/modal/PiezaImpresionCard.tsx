// src/features/pedidos/components/modal/PiezaImpresionCard.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useImpresionPieza } from "../../hooks/useImpresionPieza";
import { EstadoPieza, Pedido, PiezaImpresion } from "../../types";

const COLOR_ESTADO: Record<EstadoPieza, string> = {
  pendiente: "#6B7280",
  imprimiendo: "#2563EB",
  fallida: "#EF4444",
  lista: "#22C55E",
};

const ETIQUETA_ESTADO: Record<EstadoPieza, string> = {
  pendiente: "Pendiente",
  imprimiendo: "Imprimiendo",
  fallida: "Fallida",
  lista: "Lista",
};

function formatHoras(horasDecimal: number) {
  const totalMin = Math.round(horasDecimal * 60);
  return `${Math.floor(totalMin / 60)}h ${totalMin % 60}min`;
}

interface PiezaImpresionCardProps {
  theme: any;
  pedido: Pedido;
  pieza: PiezaImpresion;
  abierta: boolean;
  onToggle: () => void;
  onCambio: () => Promise<void>;
}

export function PiezaImpresionCard({
  theme,
  pedido,
  pieza,
  abierta,
  onToggle,
  onCambio,
}: PiezaImpresionCardProps) {
  const {
    progreso,
    gramosActuales,
    horasActuales,
    imprimiendo,
    impresoraOcupadaPorOtro,
    ocupante,
    cargando,
    iniciar,
    marcarFallida,
  } = useImpresionPieza(pedido, pieza, onCambio, abierta);

  const lista = pieza.estado === "lista";
  const yaFallo = pieza.estado === "fallida";

  const estadoVisible: EstadoPieza = imprimiendo
    ? "imprimiendo"
    : pieza.estado === "imprimiendo"
      ? "fallida"
      : pieza.estado;

  const colorEstado =
    estadoVisible === "imprimiendo"
      ? theme.primary
      : COLOR_ESTADO[estadoVisible];

  const mostrandoOcupante = impresoraOcupadaPorOtro && ocupante;

  const datos = mostrandoOcupante
    ? {
        titulo: ocupante.pieza,
        derecha: "Imprimiendo...",
        impresora: ocupante.impresoraNombre ?? "Sin asignar",
        filamento: ocupante.filamentoMaterial
          ? `${ocupante.filamentoMaterial} - ${ocupante.filamentoColor ?? ""}`
          : "Sin asignar",
        gramosTxt: `${ocupante.gramosActuales}g / ${ocupante.gramosTotales}g`,
        horasTxt: `${formatHoras(ocupante.horasActuales)} / ${formatHoras(ocupante.horasTotales)}`,
        progreso: ocupante.progreso,
      }
    : {
        titulo: pieza.nombre,
        derecha: `${pieza.unidades} und.`,
        impresora: pieza.impresoraNombre ?? "Sin asignar",
        filamento: pieza.filamentoMaterial
          ? `${pieza.filamentoMaterial} - ${pieza.filamentoColor ?? ""}`
          : "Sin asignar",
        gramosTxt: `${gramosActuales}g / ${pieza.gramosTotales}g`,
        horasTxt: `${formatHoras(horasActuales)} / ${formatHoras(pieza.horasTotales)}`,
        progreso,
      };

  const porcentaje = Math.round(datos.progreso * 100);

  const colorBarra = mostrandoOcupante
    ? "#D97706"
    : lista || datos.progreso >= 1
      ? "#22C55E"
      : theme.primary;

  const etiquetaBadge =
    estadoVisible === "imprimiendo" && !mostrandoOcupante
      ? `Imprimiendo · ${porcentaje}%`
      : ETIQUETA_ESTADO[estadoVisible];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.bgSecondary,
          borderColor: abierta ? colorEstado : theme.border,
        },
      ]}
    >
      {/* ── Cabecera (siempre visible) ── */}
      <TouchableOpacity
        style={styles.header}
        activeOpacity={0.7}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityLabel={`Pieza ${pieza.nombre}, ${ETIQUETA_ESTADO[estadoVisible]}`}
      >
        <Ionicons
          name={lista ? "checkmark-circle" : "cube-outline"}
          size={18}
          color={lista ? COLOR_ESTADO.lista : theme.primary}
        />
        <Text
          style={[styles.headerNombre, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {pieza.nombre}
        </Text>

        <View style={[styles.badge, { backgroundColor: colorEstado + "1A" }]}>
          <Text style={[styles.badgeTexto, { color: colorEstado }]}>
            {etiquetaBadge}
          </Text>
        </View>

        <Ionicons
          name={abierta ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.textSecondary}
        />
      </TouchableOpacity>

      {/* ── Detalle (solo con la card abierta) ── */}
      {abierta && (
        <View style={styles.cuerpo}>
          <Fila
            theme={theme}
            icono="cube-outline"
            texto={datos.titulo}
            valorDerecha={datos.derecha}
          />
          <Fila
            theme={theme}
            icono="print-outline"
            texto="Impresora"
            valorDerecha={datos.impresora}
          />
          <Fila
            theme={theme}
            icono="color-palette-outline"
            texto="Filamento"
            valorDerecha={datos.filamento}
          />
          <Fila
            theme={theme}
            icono="scale-outline"
            texto={datos.gramosTxt}
            iconoDerecha="time-outline"
            valorDerecha={datos.horasTxt}
          />

          <View
            style={[styles.progresoTrack, { backgroundColor: theme.bgPrimary }]}
          >
            <View
              style={[
                styles.progresoFill,
                { width: `${porcentaje}%`, backgroundColor: colorBarra },
              ]}
            />
          </View>
          <Text style={[styles.progresoTexto, { color: theme.textSecondary }]}>
            {porcentaje}% completado
          </Text>

          {/* ── Zona de acción ── */}
          {lista ? (
            <View style={styles.bannerLista}>
              <Ionicons name="checkmark-circle" size={22} color="#15803D" />
              <View style={styles.bannerContenido}>
                <Text style={styles.bannerListaTitulo}>
                  «{pieza.nombre}» lista para entregar
                </Text>
                <Text style={styles.bannerListaTexto}>
                  Impresión completada correctamente · {pieza.unidades}{" "}
                  {pieza.unidades === 1 ? "unidad" : "unidades"}.
                </Text>
              </View>
            </View>
          ) : mostrandoOcupante || impresoraOcupadaPorOtro ? (
            <View style={styles.bannerOcupada}>
              <Ionicons name="time-outline" size={22} color="#D97706" />
              <View style={styles.bannerContenido}>
                <Text style={styles.bannerOcupadaTitulo}>
                  Impresora ocupada con otro trabajo
                </Text>
                <Text style={styles.bannerOcupadaTexto}>
                  {ocupante?.pedidoCodigo
                    ? `Arriba se muestran los datos en tiempo real de «${ocupante.pieza}» (${ocupante.pedidoCodigo}). `
                    : "Arriba se muestran los datos en tiempo real del trabajo que ocupa la impresora. "}
                  Podrás iniciar esta pieza en cuanto finalice.
                </Text>
              </View>
            </View>
          ) : (
            <>
              {yaFallo && !imprimiendo && (
                <Text style={styles.avisoFallo}>
                  El último intento falló. Puedes volver a imprimir esta pieza.
                </Text>
              )}

              {!imprimiendo ? (
                <TouchableOpacity
                  style={[styles.accionBtn, { backgroundColor: theme.primary }]}
                  activeOpacity={0.85}
                  disabled={cargando}
                  onPress={iniciar}
                >
                  {cargando ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons
                        name="play-circle-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.accionBtnText}>
                        {yaFallo ? "Imprimir nuevamente" : "Iniciar impresión"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.accionBtn, { backgroundColor: "#EF4444" }]}
                  activeOpacity={0.85}
                  disabled={cargando}
                  onPress={marcarFallida}
                >
                  {cargando ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons
                        name="alert-circle-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.accionBtnText}>
                        Impresión fallida
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
}

function Fila({
  theme,
  icono,
  texto,
  valorDerecha,
  iconoDerecha,
}: {
  theme: any;
  icono: keyof typeof Ionicons.glyphMap;
  texto: string;
  valorDerecha: string;
  iconoDerecha?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.fila}>
      <View style={styles.filaIzquierda}>
        <Ionicons name={icono} size={15} color={theme.textSecondary} />
        <Text
          style={[styles.filaTexto, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {texto}
        </Text>
      </View>
      <View style={styles.filaDerecha}>
        {iconoDerecha && (
          <Ionicons name={iconoDerecha} size={14} color={theme.textSecondary} />
        )}
        <Text style={[styles.filaValor, { color: theme.textSecondary }]}>
          {valorDerecha}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  headerNombre: { flex: 1, fontSize: 14, fontWeight: "700" },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeTexto: { fontSize: 10.5, fontWeight: "800" },
  cuerpo: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filaIzquierda: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  filaDerecha: { flexDirection: "row", alignItems: "center", gap: 4 },
  filaTexto: { fontSize: 13, fontWeight: "600" },
  filaValor: { fontSize: 12.5, fontWeight: "600" },
  progresoTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 4,
  },
  progresoFill: { height: "100%", borderRadius: 4 },
  progresoTexto: { fontSize: 11, fontWeight: "600", textAlign: "right" },
  accionBtn: {
    flexDirection: "row",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  accionBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  avisoFallo: { color: "#B91C1C", fontSize: 12, fontWeight: "600" },
  bannerContenido: { flex: 1, gap: 3 },
  bannerOcupada: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  bannerOcupadaTitulo: { color: "#92400E", fontSize: 13, fontWeight: "700" },
  bannerOcupadaTexto: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
  },
  bannerLista: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#86EFAC",
  },
  bannerListaTitulo: { color: "#166534", fontSize: 13, fontWeight: "700" },
  bannerListaTexto: {
    color: "#15803D",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
  },
});
