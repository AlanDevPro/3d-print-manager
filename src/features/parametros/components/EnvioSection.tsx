import { spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import React, { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../../../../supabase/client";
import { parametrosStyles } from "./styles";

interface EnvioValores {
  recogidaLocal?: number;
  envioLocalDelivery?: number;
  envioNacionalCourier?: number;
}

interface EnvioSectionProps {
  envio: EnvioValores;
  empresaId?: string | null;
  onChange: (cambios: Partial<EnvioValores>) => void;
}

interface MetodoResumen {
  clave: string;
  etiqueta: string;
  totalIngresos: number;
  totalEgresos: number;
  balance: number;
  tieneMovimientos: boolean;
}

const METODOS_BASE: { clave: string; etiqueta: string }[] = [
  { clave: "QR", etiqueta: "QR" },
  { clave: "EFECTIVO", etiqueta: "Efectivo" },
  { clave: "TRANSFERENCIA", etiqueta: "Transferencia" },
];

function normalizarClaveMetodo(raw?: string | null): string {
  const valor = (raw || "OTRO").trim().toUpperCase();
  if (valor.includes("QR")) return "QR";
  if (valor.includes("EFECTIVO") || valor.includes("CASH")) return "EFECTIVO";
  if (
    valor.includes("TRANSFERENCIA") ||
    valor.includes("BANCO") ||
    valor.includes("BANK")
  ) {
    return "TRANSFERENCIA";
  }
  return valor;
}

function formatearEtiquetaMetodo(clave: string): string {
  const base = METODOS_BASE.find((m) => m.clave === clave);
  if (base) return base.etiqueta;
  return clave.charAt(0) + clave.slice(1).toLowerCase();
}

export function EnvioSection({
  envio,
  empresaId,
  onChange,
}: EnvioSectionProps) {
  const { theme } = useContext(ThemeContext);

  // Estados de despliegue independientes para cada sección
  const [expandidoEnvios, setExpandidoEnvios] = useState(true);
  const [expandidoFinanzas, setExpandidoFinanzas] = useState(true);

  const [cargandoFinanzas, setCargandoFinanzas] = useState(false);
  const [metodosResumen, setMetodosResumen] = useState<MetodoResumen[]>(() =>
    METODOS_BASE.map((m) => ({
      clave: m.clave,
      etiqueta: m.etiqueta,
      totalIngresos: 0,
      totalEgresos: 0,
      balance: 0,
      tieneMovimientos: false,
    })),
  );
  const [metodoSeleccionado, setMetodoSeleccionado] = useState<string>("QR");

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [subiendoQr, setSubiendoQr] = useState(false);

  useEffect(() => {
    if (!empresaId) return;

    const cargarDatosFinancierosYQr = async () => {
      setCargandoFinanzas(true);
      try {
        // 1. Cargar la URL del QR desde configuracion_empresa
        const { data: configData } = await supabase
          .from("configuracion_empresa")
          .select("qr_pago_url")
          .eq("empresa_id", empresaId)
          .maybeSingle();

        setQrUrl(configData?.qr_pago_url ?? null);

        // 2. Cargar ingresos históricos por método
        const { data: ingresosData, error: errIng } = await supabase
          .from("ingresos")
          .select("metodo, monto")
          .eq("empresa_id", empresaId);

        if (errIng) throw errIng;

        // 3. Cargar egresos históricos por método
        const { data: egresosData, error: errEgr } = await supabase
          .from("egresos")
          .select("metodo, monto")
          .eq("empresa_id", empresaId);

        if (errEgr) throw errEgr;

        // 4. Inicializar siempre con QR, Efectivo y Transferencia en 0
        const mapaMetodos: Record<
          string,
          { ingresos: number; egresos: number; movimientos: number }
        > = {};

        METODOS_BASE.forEach((m) => {
          mapaMetodos[m.clave] = { ingresos: 0, egresos: 0, movimientos: 0 };
        });

        (ingresosData || []).forEach((item) => {
          const clave = normalizarClaveMetodo(item.metodo);
          if (!mapaMetodos[clave]) {
            mapaMetodos[clave] = { ingresos: 0, egresos: 0, movimientos: 0 };
          }
          mapaMetodos[clave].ingresos += Number(item.monto ?? 0);
          mapaMetodos[clave].movimientos += 1;
        });

        (egresosData || []).forEach((item) => {
          const clave = normalizarClaveMetodo(item.metodo);
          if (!mapaMetodos[clave]) {
            mapaMetodos[clave] = { ingresos: 0, egresos: 0, movimientos: 0 };
          }
          mapaMetodos[clave].egresos += Number(item.monto ?? 0);
          mapaMetodos[clave].movimientos += 1;
        });

        // 5. Ordenar manteniendo primero QR, Efectivo, Transferencia y luego cualquier adicional
        const clavesBase = METODOS_BASE.map((m) => m.clave);
        const clavesExtras = Object.keys(mapaMetodos).filter(
          (k) => !clavesBase.includes(k),
        );
        const clavesOrdenadas = [...clavesBase, ...clavesExtras];

        const resumenes: MetodoResumen[] = clavesOrdenadas.map((clave) => {
          const datos = mapaMetodos[clave];
          return {
            clave,
            etiqueta: formatearEtiquetaMetodo(clave),
            totalIngresos: datos.ingresos,
            totalEgresos: datos.egresos,
            balance: datos.ingresos - datos.egresos,
            tieneMovimientos: datos.movimientos > 0,
          };
        });

        setMetodosResumen(resumenes);
        setMetodoSeleccionado((prev) =>
          resumenes.some((r) => r.clave === prev) ? prev : "QR",
        );
      } catch (error: any) {
        console.error("Error al cargar finanzas por método de pago:", error);
      } finally {
        setCargandoFinanzas(false);
      }
    };

    cargarDatosFinancierosYQr();
  }, [empresaId]);

  const seleccionarYSubirQr = async () => {
    if (!empresaId) {
      Alert.alert("Error", "No se encontró una empresa activa vinculada.");
      return;
    }

    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert(
        "Permisos requeridos",
        "Se requieren permisos para acceder a la galería.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    setSubiendoQr(true);
    try {
      const imageAsset = result.assets[0];
      const extension = imageAsset.uri.split(".").pop()?.toLowerCase() || "jpg";
      const contentType = extension === "png" ? "image/png" : "image/jpeg";

      const filePath = `qr/${empresaId}.${extension}`;
      const file = new File(imageAsset.uri);
      const arrayBuffer = await file.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from("empresa-assets")
        .upload(filePath, arrayBuffer, {
          contentType,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("empresa-assets")
        .getPublicUrl(filePath);

      const baseUrl = publicUrlData.publicUrl;
      const urlConCacheBuster = `${baseUrl}?t=${Date.now()}`;

      const { error: dbError } = await supabase
        .from("configuracion_empresa")
        .upsert(
          { empresa_id: empresaId, qr_pago_url: urlConCacheBuster },
          { onConflict: "empresa_id" },
        );

      if (dbError) throw dbError;

      setQrUrl(urlConCacheBuster);
      Alert.alert(
        "Éxito",
        "Código QR actualizado y reemplazado correctamente.",
      );
    } catch (err: any) {
      console.error("Error al subir QR:", err);
      Alert.alert("Error", err.message || "No se pudo subir la imagen del QR.");
    } finally {
      setSubiendoQr(false);
    }
  };

  // Función auxiliar para asignar un icono dinámico según el método de pago
  const getMetodoIcon = (clave: string): keyof typeof Ionicons.glyphMap => {
    const m = clave.toUpperCase();
    if (m.includes("QR")) return "qr-code-outline";
    if (m.includes("EFECTIVO") || m.includes("CASH")) return "cash-outline";
    if (m.includes("TARJETA") || m.includes("CARD")) return "card-outline";
    if (
      m.includes("TRANSFERENCIA") ||
      m.includes("BANCO") ||
      m.includes("BANK")
    ) {
      return "swap-horizontal-outline";
    }
    return "wallet-outline";
  };

  const resumenActual =
    metodosResumen.find((m) => m.clave === metodoSeleccionado) ??
    metodosResumen[0];
  const esMetodoQr = metodoSeleccionado === "QR";

  return (
    <View style={styles.containerPrincipal}>
      {/* ========================================================= */}
      {/* SECCIÓN 1: TARIFAS DE ENVÍO (COMENTADA) */}
      {/* ========================================================= */}
      {/* 
      <View
        style={[
          parametrosStyles.card,
          { backgroundColor: theme.bgSurface, borderColor: theme.border },
        ]}
      >
        <Pressable
          style={[
            styles.headerRow1,
            {
              borderBottomColor: expandidoEnvios ? theme.border : "transparent",
            },
          ]}
          onPress={() => setExpandidoEnvios((prev) => !prev)}
          hitSlop={8}
        >
          <View style={parametrosStyles.cardHeaderRow}>
            <Ionicons name="rocket-outline" size={18} color={theme.primary} />
            <Text
              style={[parametrosStyles.cardTitle, { color: theme.textPrimary }]}
            >
              Tarifas de Envío
            </Text>
          </View>
          <Ionicons
            name={expandidoEnvios ? "chevron-up" : "chevron-down"}
            size={16}
            color={theme.textMuted}
          />
        </Pressable>

        {expandidoEnvios && (
          <View style={styles.contentContainer}>
            ...
          </View>
        )}
      </View>
      */}

      {/* ========================================================= */}
      {/* SECCIÓN 2: RESUMEN HISTÓRICO POR MÉTODOS DE PAGO            */}
      {/* ========================================================= */}
      <View
        style={[
          parametrosStyles.card,
          {
            backgroundColor: theme.bgSurface,
            borderColor: theme.border,
            marginTop: 12,
          },
        ]}
      >
        <Pressable
          style={[
            styles.headerRow1,
            {
              borderBottomColor: expandidoFinanzas
                ? theme.border
                : "transparent",
            },
          ]}
          onPress={() => setExpandidoFinanzas((prev) => !prev)}
          hitSlop={8}
        >
          <View style={parametrosStyles.cardHeaderRow}>
            <Ionicons
              name="stats-chart-outline"
              size={18}
              color={theme.primary}
            />
            <Text
              style={[parametrosStyles.cardTitle, { color: theme.textPrimary }]}
            >
              Resumen Histórico por Métodos de Pago
            </Text>
          </View>
          <Ionicons
            name={expandidoFinanzas ? "chevron-up" : "chevron-down"}
            size={16}
            color={theme.textMuted}
          />
        </Pressable>

        {expandidoFinanzas && (
          <View style={styles.contentContainer}>
            {/* Tabs siempre visibles: QR, Efectivo y Transferencia */}
            <View style={styles.tabsContainer}>
              {metodosResumen.map((item) => {
                const activo = item.clave === metodoSeleccionado;
                return (
                  <Pressable
                    key={item.clave}
                    style={[
                      styles.tabButton,
                      {
                        borderColor: activo ? theme.primary : theme.border,
                        backgroundColor: activo
                          ? theme.primary + "15"
                          : theme.bgSecondary,
                      },
                    ]}
                    onPress={() => setMetodoSeleccionado(item.clave)}
                  >
                    <Ionicons
                      name={getMetodoIcon(item.clave)}
                      size={14}
                      color={activo ? theme.primary : theme.textMuted}
                    />
                    <Text
                      style={[
                        styles.tabText,
                        { color: activo ? theme.primary : theme.textMuted },
                      ]}
                    >
                      {item.etiqueta}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {cargandoFinanzas ? (
              <ActivityIndicator
                size="small"
                color={theme.primary}
                style={styles.loader}
              />
            ) : resumenActual && resumenActual.tieneMovimientos ? (
              <View
                style={[
                  styles.cardResumen,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.filaMétrica}>
                  <View style={styles.metricaLabelContainer}>
                    <Ionicons name="trending-up" size={16} color="#10B981" />
                    <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                      Ingresos Totales:
                    </Text>
                  </View>
                  <Text style={[styles.valorMétrica, { color: "#10B981" }]}>
                    + {resumenActual.totalIngresos.toFixed(2)} Bs
                  </Text>
                </View>

                <View style={styles.filaMétrica}>
                  <View style={styles.metricaLabelContainer}>
                    <Ionicons name="trending-down" size={16} color="#EF4444" />
                    <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                      Egresos Totales:
                    </Text>
                  </View>
                  <Text style={[styles.valorMétrica, { color: "#EF4444" }]}>
                    - {resumenActual.totalEgresos.toFixed(2)} Bs
                  </Text>
                </View>

                <View
                  style={[
                    styles.dividerMini,
                    { backgroundColor: theme.border },
                  ]}
                />

                <View style={styles.filaMétrica}>
                  <View style={styles.metricaLabelContainer}>
                    <Ionicons
                      name="wallet-outline"
                      size={16}
                      color={theme.primary}
                    />
                    <Text
                      style={{
                        color: theme.textPrimary,
                        fontWeight: "700",
                        fontSize: 13,
                      }}
                    >
                      Balance Neto:
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.valorMétrica,
                      {
                        color:
                          resumenActual.balance >= 0
                            ? theme.primary
                            : "#EF4444",
                      },
                    ]}
                  >
                    {resumenActual.balance.toFixed(2)} Bs
                  </Text>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.emptyStateCard,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Ionicons
                  name="receipt-outline"
                  size={24}
                  color={theme.textMuted}
                />
                <Text
                  style={[styles.emptyStateTitle, { color: theme.textPrimary }]}
                >
                  Aún no hay movimientos registrados
                </Text>
                <Text
                  style={[
                    styles.emptyStateSubtitle,
                    { color: theme.textMuted },
                  ]}
                >
                  Cuando registres ingresos o egresos mediante{" "}
                  <Text style={{ fontWeight: "700", color: theme.textPrimary }}>
                    {resumenActual?.etiqueta ?? "este método"}
                  </Text>
                  , aquí visualizarás el balance y resumen histórico.
                </Text>
              </View>
            )}

            {/* Apartado de configuración y subida de QR siempre visible al seleccionar QR */}
            {esMetodoQr && (
              <View
                style={[
                  styles.qrContainer,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.subtituloRow}>
                  <Ionicons
                    name="qr-code-outline"
                    size={16}
                    color={theme.primary}
                  />
                  <Text style={[styles.qrTitle, { color: theme.textPrimary }]}>
                    Código QR de Cobros
                  </Text>
                </View>

                <Text style={[styles.qrHelperText, { color: theme.textMuted }]}>
                  Este código QR se mostrará a tus clientes al generar cobros o
                  cotizaciones.
                </Text>

                {qrUrl ? (
                  <Image
                    source={{ uri: qrUrl }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View
                    style={[
                      styles.qrPlaceholder,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.bgPrimary,
                      },
                    ]}
                  >
                    <Ionicons
                      name="image-outline"
                      size={28}
                      color={theme.textMuted}
                      style={{ marginBottom: 4 }}
                    />
                    <Text
                      style={{
                        color: theme.textMuted,
                        fontSize: 12,
                        textAlign: "center",
                      }}
                    >
                      Aún no has cargado un código QR para tu taller
                    </Text>
                  </View>
                )}

                <Pressable
                  style={[
                    styles.botonQr,
                    { backgroundColor: theme.primary },
                    subiendoQr && { opacity: 0.6 },
                  ]}
                  onPress={seleccionarYSubirQr}
                  disabled={subiendoQr}
                >
                  <View style={styles.botonContenido}>
                    <Ionicons
                      name={
                        subiendoQr
                          ? "hourglass-outline"
                          : "cloud-upload-outline"
                      }
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.botonQrTexto}>
                      {subiendoQr
                        ? "Subiendo..."
                        : qrUrl
                          ? "Cambiar código QR"
                          : "Subir código QR"}
                    </Text>
                  </View>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  containerPrincipal: {
    width: "100%",
  },
  headerRow1: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.xs || 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contentContainer: {
    marginTop: spacing.xs || 8,
    gap: 8,
  },
  campoContainerWrapper: {
    marginVertical: 4,
  },
  subtituloRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
    marginTop: 2,
  },
  dividerMini: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
  loader: {
    marginVertical: 16,
  },
  tabsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  cardResumen: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  emptyStateCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  emptyStateTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  emptyStateSubtitle: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
  },
  filaMétrica: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metricaLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  valorMétrica: {
    fontSize: 14,
    fontWeight: "700",
  },
  qrContainer: {
    marginTop: 6,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  qrTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  qrHelperText: {
    fontSize: 11.5,
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 16,
  },
  qrImage: {
    width: 160,
    height: 160,
    borderRadius: 8,
    marginBottom: 12,
  },
  qrPlaceholder: {
    width: 160,
    height: 160,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    padding: 12,
  },
  botonQr: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: "center",
  },
  botonContenido: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  botonQrTexto: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },
});
