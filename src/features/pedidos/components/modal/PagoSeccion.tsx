// src/features/pedidos/components/modal/PagoSeccion.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { PAGO_CONFIG } from "../../constants";
import {
  confirmarEntregaPedido,
  metodoRequiereComprobante,
} from "../../services/pedidosService";
import { EstadoPago, MetodoPago, Pedido } from "../../types";
import { formatBs } from "../../utils/formato";
import { FilaDetalle } from "./FilaDetalle";
import { SeccionModal } from "./SeccionModal";

interface PagoSeccionProps {
  theme: any;
  pedido: Pedido;
  qrPagoUrl: string | null;
  onVerificarPago?: (montoPersonalizado?: number) => void;
  onEntregaConfirmada: () => Promise<void>;
  cargandoConfirmacion?: boolean;
}

const PAGO_ICONOS: Record<EstadoPago, keyof typeof Ionicons.glyphMap> = {
  sin_pagar: "alert-circle-outline",
  anticipo: "time-outline",
  pagado: "checkmark-circle-outline",
};

export function PagoSeccion({
  theme,
  pedido,
  qrPagoUrl,
  onVerificarPago,
  onEntregaConfirmada,
  cargandoConfirmacion = false,
}: PagoSeccionProps) {
  const [modalImagenVisible, setModalImagenVisible] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Estados para la funcionalidad de cambiar el monto del anticipo
  const [editandoMonto, setEditandoMonto] = useState(false);
  const [nuevoMontoAnticipo, setNuevoMontoAnticipo] = useState("");

  const imagenComprobante = pedido.pago.comprobanteUrl;
  const saldoPendiente = Math.max(
    0,
    pedido.pago.total - pedido.pago.montoCobrado,
  );

  const esQr = pedido.pago.metodo?.toLowerCase().includes("qr");
  const esMetodoQr =
    esQr || pedido.pago.metodo?.toLowerCase().includes("transferencia");

  const requiereComprobante = metodoRequiereComprobante(pedido.pago.metodo);
  const comprobantePresente = Boolean(imagenComprobante);
  const puedeVerificarAnticipo = !requiereComprobante || comprobantePresente;

  const estadoActualConfig =
    PAGO_CONFIG[pedido.pago.estado] || PAGO_CONFIG.sin_pagar;

  // 🔧 FIX: el flujo de botones/mensajes ahora se decide por
  // pedido.pago.verificado (fuente de verdad real), no por pedido.estado.
  const pagoVerificado = pedido.pago.verificado === true;

  // Misma lógica que useImpresionPedido, para saber si la impresora está
  // ocupada con OTRA pieza mientras este pedido espera turno.
  const propiaEnImpresion =
    Boolean(pedido.impresion?.fechaInicioImpresion) &&
    pedido.estado === "en_impresion";
  const impresoraOcupadaPorOtro =
    !propiaEnImpresion && pedido.impresion?.impresoraEstado === "imprimiendo";

  const handleConfirmarEntrega = () => {
    const yaPagado = pedido.pago.estado === "pagado";

    Alert.alert(
      yaPagado ? "Confirmar entrega" : "Confirmar pago y entrega",
      yaPagado
        ? "El pago ya fue confirmado. Esto marcará el pedido como entregado. ¿Continuar?"
        : "Esto registrará el cobro final, generará el ingreso correspondiente y marcará el pedido como entregado. ¿Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: async () => {
            try {
              setConfirmando(true);
              await confirmarEntregaPedido(
                pedido.id,
                (pedido.pago.metodo as MetodoPago) || "efectivo",
              );
              await onEntregaConfirmada();
            } catch (e: any) {
              Alert.alert(
                "Error",
                e.message || "No se pudo confirmar la entrega.",
              );
            } finally {
              setConfirmando(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SeccionModal titulo="Control de Pago" icono="card-outline" theme={theme}>
      <View
        style={[
          styles.cardContenedor,
          {
            backgroundColor: theme.bgSecondary || "#F9FAFB",
            borderColor: theme.border || "#E5E7EB",
          },
        ]}
      >
        <View style={styles.encabezadoRow}>
          <View style={styles.metodoInfoGroup}>
            <View
              style={[
                styles.metodoIconoCircle,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Ionicons
                name={esMetodoQr ? "qr-code-outline" : "cash-outline"}
                size={18}
                color={theme.primary}
              />
            </View>
            <View>
              <Text
                style={[styles.metodoLabelSub, { color: theme.textSecondary }]}
              >
                Método registrado
              </Text>
              <Text style={[styles.metodoNombre, { color: theme.textPrimary }]}>
                {pedido.pago.metodo
                  ? pedido.pago.metodo.toUpperCase()
                  : "SIN MÉTODO"}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.pagoEstadoBadge,
              { backgroundColor: estadoActualConfig.color },
            ]}
          >
            <Ionicons
              name={PAGO_ICONOS[pedido.pago.estado]}
              size={13}
              color="#FFFFFF"
            />
            <Text style={styles.pagoEstadoBadgeText}>
              {estadoActualConfig.label}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.divisor,
            { backgroundColor: theme.border || "#E5E7EB" },
          ]}
        />

        <View style={styles.desgloseContenedor}>
          <FilaDetalle
            theme={theme}
            label="Total"
            valor={formatBs(pedido.pago.total)}
            icono="calculator-outline"
          />
          <FilaDetalle
            theme={theme}
            label="Cobrado"
            valor={formatBs(pedido.pago.montoCobrado)}
            icono="wallet-outline"
          />
          <FilaDetalle
            theme={theme}
            label="Saldo pendiente"
            valor={formatBs(saldoPendiente)}
            destacado={saldoPendiente > 0}
            icono="hourglass-outline"
          />
        </View>

        {/* Comprobante adjunto solo cuando el pedido está en estado PENDIENTE y aún no se verifica */}
        {esMetodoQr && pedido.estado === "pendiente" && !pagoVerificado && (
          <View style={styles.seccionComprobanteWrapper}>
            <Text
              style={[styles.comprobanteLabel, { color: theme.textSecondary }]}
            >
              Comprobante adjunto por el cliente
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.comprobanteBox,
                {
                  backgroundColor: theme.bgPrimary || "#FFFFFF",
                  borderColor: theme.border || "#E5E7EB",
                },
              ]}
              onPress={() => imagenComprobante && setModalImagenVisible(true)}
              disabled={!imagenComprobante}
            >
              {imagenComprobante ? (
                <>
                  <Image
                    source={{ uri: imagenComprobante }}
                    style={styles.comprobanteImage}
                    resizeMode="cover"
                  />
                  <View style={styles.overlayAmpliar}>
                    <Ionicons name="scan-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.overlayAmpliarText}>
                      Tocar para ampliar
                    </Text>
                  </View>
                </>
              ) : (
                <View style={styles.comprobantePlaceholder}>
                  <Ionicons
                    name="image-outline"
                    size={28}
                    color={theme.textSecondary || "#9CA3AF"}
                  />
                  <Text
                    style={[
                      styles.placeholderText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Aún no hay comprobante del cliente
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================
            1. NO VERIFICADO — solo aplica mientras el pedido está pendiente.
               Muestra el flujo de verificación (botón, edición de monto,
               o aviso de que falta comprobante).
           ============================================================ */}
        {!pagoVerificado && pedido.estado === "pendiente" && (
          <>
            {!pedido.pago.metodo ? (
              <View style={styles.esperandoComprobanteBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={16}
                  color="#D97706"
                />
                <Text style={styles.esperandoComprobanteText}>
                  El cliente aún no ha confirmado el método de pago.
                </Text>
              </View>
            ) : editandoMonto ? (
              <View style={styles.editarMontoContainer}>
                <Text
                  style={[
                    styles.comprobanteLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Ingrese el monto real pagado como anticipo:
                </Text>
                <View
                  style={[
                    styles.inputMontoRow,
                    {
                      backgroundColor: theme.bgPrimary || "#FFFFFF",
                      borderColor: theme.border || "#E5E7EB",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.inputMontoSimbolo,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Bs
                  </Text>
                  <TextInput
                    style={[
                      styles.inputMontoField,
                      { color: theme.textPrimary },
                    ]}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={theme.textMuted || "#9CA3AF"}
                    value={nuevoMontoAnticipo}
                    onChangeText={setNuevoMontoAnticipo}
                    autoFocus
                  />
                </View>
                <View style={styles.editarMontoBotonesRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[
                      styles.cancelarEdicionBtn,
                      { borderColor: theme.border || "#E5E7EB" },
                    ]}
                    onPress={() => {
                      setEditandoMonto(false);
                      setNuevoMontoAnticipo("");
                    }}
                  >
                    <Text
                      style={[
                        styles.cancelarEdicionText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Cancelar
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.guardarMontoBtn,
                      { backgroundColor: "#10B981" },
                    ]}
                    disabled={
                      !nuevoMontoAnticipo || parseFloat(nuevoMontoAnticipo) <= 0
                    }
                    onPress={() => {
                      const montoNum = parseFloat(nuevoMontoAnticipo);
                      if (isNaN(montoNum) || montoNum <= 0) {
                        Alert.alert(
                          "Error",
                          "Ingrese un monto válido mayor a 0.",
                        );
                        return;
                      }
                      if (onVerificarPago) {
                        onVerificarPago(montoNum);
                      }
                      setEditandoMonto(false);
                    }}
                  >
                    <Text style={styles.guardarMontoText}>
                      Verificar con este monto
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : puedeVerificarAnticipo ? (
              <>
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={cargandoConfirmacion || pedido.pago.total <= 0}
                  style={[
                    styles.confirmarBtn,
                    {
                      backgroundColor:
                        pedido.pago.total > 0 ? "#10B981" : "#9CA3AF",
                    },
                    cargandoConfirmacion && { opacity: 0.7 },
                  ]}
                  onPress={() => onVerificarPago && onVerificarPago()}
                >
                  {cargandoConfirmacion ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.confirmarBtnText}>
                        {pedido.pago.total > 0
                          ? pedido.pago.tipo === "pago_final"
                            ? "Verificar pago total y pasar a producción"
                            : "Verificar anticipo y pasar a producción"
                          : "Monto total inválido (0 Bs)"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.cambiarMontoBtn,
                    {
                      borderColor: theme.border || "#E5E7EB",
                      backgroundColor: theme.bgPrimary || "#FFFFFF",
                    },
                  ]}
                  onPress={() => {
                    setNuevoMontoAnticipo(
                      pedido.pago.montoCobrado
                        ? pedido.pago.montoCobrado.toString()
                        : "",
                    );
                    setEditandoMonto(true);
                  }}
                >
                  <Ionicons
                    name="create-outline"
                    size={15}
                    color={theme.primary}
                  />
                  <Text
                    style={[
                      styles.cambiarMontoBtnText,
                      { color: theme.primary },
                    ]}
                  >
                    Cambiar monto del anticipo
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.esperandoComprobanteBanner}>
                <Ionicons name="hourglass-outline" size={16} color="#D97706" />
                <Text style={styles.esperandoComprobanteText}>
                  Este método requiere comprobante — esperando que el cliente lo
                  suba
                </Text>
              </View>
            )}
          </>
        )}

        {/* ============================================================
            2. VERIFICADO + ESTADO "listo" — falta el pago final o solo
               confirmar entrega (esto ya considera pago.estado internamente).
           ============================================================ */}
        {pagoVerificado &&
          pedido.estado === "listo" &&
          (pedido.pago.estado === "pagado" ? (
            <>
              <View style={styles.verificadoBanner}>
                <Ionicons name="shield-checkmark" size={16} color="#10B981" />
                <Text style={styles.verificadoBannerText}>
                  Pago confirmado. Pedido listo para entregar.
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={confirmando}
                style={[
                  styles.confirmarBtn,
                  { backgroundColor: "#10B981" },
                  confirmando && { opacity: 0.7 },
                ]}
                onPress={handleConfirmarEntrega}
              >
                {confirmando ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-done-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.confirmarBtnText}>
                      Confirmar entrega del pedido
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              {esQr && qrPagoUrl && (
                <View style={styles.qrEmpresaWrapper}>
                  <Text
                    style={[
                      styles.comprobanteLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    QR de la empresa
                  </Text>
                  <Image
                    source={{ uri: qrPagoUrl }}
                    style={styles.qrEmpresaImage}
                    resizeMode="contain"
                  />
                </View>
              )}
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={confirmando}
                style={[
                  styles.confirmarBtn,
                  { backgroundColor: "#10B981" },
                  confirmando && { opacity: 0.7 },
                ]}
                onPress={handleConfirmarEntrega}
              >
                {confirmando ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-done-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.confirmarBtnText}>
                      Confirmar pago y entrega del pedido
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ))}

        {/* ============================================================
            3. VERIFICADO + ESTADO "entregado"
           ============================================================ */}
        {pagoVerificado && pedido.estado === "entregado" && (
          <View style={styles.verificadoBanner}>
            <Ionicons name="shield-checkmark" size={16} color="#10B981" />
            <Text style={styles.verificadoBannerText}>
              Pago completo y pedido entregado
            </Text>
          </View>
        )}

        {/* ============================================================
            4. VERIFICADO + cualquier otro estado (pendiente-verificado
               esperando turno, en_cola, en_impresion) — mensaje único que
               cambia según si la impresora está libre, ocupada con otra
               pieza, o imprimiendo este mismo pedido.
           ============================================================ */}
        {pagoVerificado &&
          pedido.estado !== "listo" &&
          pedido.estado !== "entregado" && (
            <View
              style={[
                styles.verificadoBannerPro,
                {
                  backgroundColor: theme.primary + "12",
                  borderColor: theme.primary + "30",
                },
              ]}
            >
              <View
                style={[
                  styles.proIconCircle,
                  { backgroundColor: theme.primary + "20" },
                ]}
              >
                <Ionicons
                  name={
                    impresoraOcupadaPorOtro
                      ? "hourglass-outline"
                      : propiaEnImpresion
                        ? "print-outline"
                        : "layers-outline"
                  }
                  size={18}
                  color={theme.primary}
                />
              </View>
              <View style={styles.proTextContainer}>
                <Text style={[styles.proTitleText, { color: theme.primary }]}>
                  {impresoraOcupadaPorOtro
                    ? "Pago verificado — Esperando impresora"
                    : propiaEnImpresion
                      ? "Pago verificado — Impresión en curso"
                      : "Pago verificado — En cola de impresión"}
                </Text>
                <Text
                  style={[styles.proDescText, { color: theme.textSecondary }]}
                >
                  {impresoraOcupadaPorOtro
                    ? "La impresora está ocupada terminando otra pieza. En cuanto quede libre, podrás iniciar la impresión de este pedido."
                    : propiaEnImpresion
                      ? "La impresora se encuentra trabajando en la pieza. Esperando a que finalice para completar el ciclo."
                      : "El pedido está listo para iniciar impresión en cuanto la impresora esté disponible."}
                </Text>
              </View>
            </View>
          )}
      </View>

      <Modal
        visible={modalImagenVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalImagenVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalImagenVisible(false)}>
          <View style={styles.modalBg}>
            <TouchableOpacity
              style={styles.modalCerrarBtn}
              onPress={() => setModalImagenVisible(false)}
            >
              <Ionicons name="close-circle" size={32} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableWithoutFeedback>
              <View style={styles.modalImagenWrapper}>
                {imagenComprobante && (
                  <Image
                    source={{ uri: imagenComprobante }}
                    style={styles.modalImagenFull}
                    resizeMode="contain"
                  />
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SeccionModal>
  );
}

const styles = StyleSheet.create({
  cardContenedor: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  encabezadoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metodoInfoGroup: { flexDirection: "row", alignItems: "center", gap: 10 },
  metodoIconoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  metodoLabelSub: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  metodoNombre: { fontSize: 13, fontWeight: "700" },
  pagoEstadoBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pagoEstadoBadgeText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  divisor: { height: 1, marginVertical: 12 },
  desgloseContenedor: { gap: 4 },
  seccionComprobanteWrapper: { marginTop: 14, alignItems: "center" },
  comprobanteLabel: { fontSize: 11, fontWeight: "600", marginBottom: 8 },
  comprobanteBox: {
    width: "80%",
    height: 140,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  comprobanteImage: { width: "100%", height: "100%" },
  overlayAmpliar: {
    position: "absolute",
    bottom: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  overlayAmpliarText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "600" },
  comprobantePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  placeholderText: { fontSize: 11, fontWeight: "500" },
  qrEmpresaWrapper: { marginTop: 14, alignItems: "center" },
  qrEmpresaImage: { width: 160, height: 160, borderRadius: 12 },
  confirmarBtn: {
    flexDirection: "row",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  confirmarBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  cambiarMontoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  cambiarMontoBtnText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  editarMontoContainer: {
    marginTop: 14,
    gap: 8,
  },
  inputMontoRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
  },
  inputMontoSimbolo: {
    fontSize: 14,
    fontWeight: "700",
    marginRight: 8,
  },
  inputMontoField: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 8,
  },
  editarMontoBotonesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  cancelarEdicionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelarEdicionText: {
    fontSize: 13,
    fontWeight: "600",
  },
  guardarMontoBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  guardarMontoText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },
  esperandoComprobanteBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
  },
  esperandoComprobanteText: {
    color: "#D97706",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    flexShrink: 1,
  },
  verificadoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#10B98122",
  },
  verificadoBannerText: { color: "#10B981", fontSize: 13, fontWeight: "700" },
  verificadoBannerPro: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  proIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  proTextContainer: {
    flex: 1,
  },
  proTitleText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  proDescText: {
    fontSize: 11.5,
    fontWeight: "500",
    marginTop: 2,
  },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCerrarBtn: { position: "absolute", top: 40, right: 20, zIndex: 10 },
  modalImagenWrapper: {
    width: "100%",
    height: "80%",
    justifyContent: "center",
    alignItems: "center",
  },
  modalImagenFull: { width: "100%", height: "100%" },
});
