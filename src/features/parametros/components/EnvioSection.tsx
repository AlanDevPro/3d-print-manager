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
import { ParametroCampoNumero } from "../../../components/ui/ParametroCampo";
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
  metodo: string;
  totalIngresos: number;
  totalEgresos: number;
  balance: number;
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
  const [metodosResumen, setMetodosResumen] = useState<MetodoResumen[]>([]);
  const [metodoSeleccionado, setMetodoSeleccionado] = useState<string>("");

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

        if (configData?.qr_pago_url) {
          setQrUrl(configData.qr_pago_url);
        }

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

        // 4. Agrupar dinámicamente por métodos de pago
        const mapaMetodos: Record<
          string,
          { ingresos: number; egresos: number }
        > = {};

        (ingresosData || []).forEach((item) => {
          const metodoNorm = (item.metodo || "OTRO").trim().toUpperCase();
          if (!mapaMetodos[metodoNorm]) {
            mapaMetodos[metodoNorm] = { ingresos: 0, egresos: 0 };
          }
          mapaMetodos[metodoNorm].ingresos += Number(item.monto ?? 0);
        });

        (egresosData || []).forEach((item) => {
          const metodoNorm = (item.metodo || "OTRO").trim().toUpperCase();
          if (!mapaMetodos[metodoNorm]) {
            mapaMetodos[metodoNorm] = { ingresos: 0, egresos: 0 };
          }
          mapaMetodos[metodoNorm].egresos += Number(item.monto ?? 0);
        });

        const resumenes: MetodoResumen[] = Object.keys(mapaMetodos).map(
          (key) => {
            const ing = mapaMetodos[key].ingresos;
            const egr = mapaMetodos[key].egresos;
            return {
              metodo: key,
              totalIngresos: ing,
              totalEgresos: egr,
              balance: ing - egr,
            };
          },
        );

        setMetodosResumen(resumenes);
        if (resumenes.length > 0) {
          setMetodoSeleccionado(resumenes[0].metodo);
        }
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
        .upsert({ empresa_id: empresaId, qr_pago_url: urlConCacheBuster });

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
  const getMetodoIcon = (metodo: string): keyof typeof Ionicons.glyphMap => {
    const m = metodo.toUpperCase();
    if (m.includes("QR")) return "qr-code-outline";
    if (m.includes("EFECTIVO") || m.includes("CASH")) return "cash-outline";
    if (m.includes("TARJETA") || m.includes("CARD")) return "card-outline";
    if (
      m.includes("TRANSFERENCIA") ||
      m.includes("BANCO") ||
      m.includes("BANK")
    )
      return "swap-horizontal-outline";
    return "wallet-outline";
  };

  const resumenActual = metodosResumen.find(
    (m) => m.metodo === metodoSeleccionado,
  );
  const esMetodoQr = metodoSeleccionado.includes("QR");

  return (
    <View style={styles.containerPrincipal}>
      {/* ========================================================= */}
      {/* SECCIÓN 1: TARIFAS DE ENVÍO */}
      {/* ========================================================= */}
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
            {/* Campo 1: Recogida en Local */}
            <View style={styles.campoContainerWrapper}>
              <ParametroCampoNumero
                label="Recogida en Local"
                icon="storefront-outline"
                value={envio.recogidaLocal ?? 0}
                sufijo="Bs"
                onChange={(recogidaLocal) => onChange({ recogidaLocal })}
              />
            </View>

            {/* Campo 2: Envíos Locales / Delivery */}
            <View style={styles.campoContainerWrapper}>
              <ParametroCampoNumero
                label="Envíos Locales / Delivery"
                icon="bicycle-outline"
                value={envio.envioLocalDelivery ?? 0}
                sufijo="Bs"
                onChange={(envioLocalDelivery) =>
                  onChange({ envioLocalDelivery })
                }
              />
            </View>

            {/* Campo 3: Envíos Nacionales / Courier */}
            <View style={styles.campoContainerWrapper}>
              <ParametroCampoNumero
                label="Envíos Nacionales / Courier"
                icon="airplane-outline"
                value={envio.envioNacionalCourier ?? 0}
                sufijo="Bs"
                onChange={(envioNacionalCourier) =>
                  onChange({ envioNacionalCourier })
                }
              />
            </View>
          </View>
        )}
      </View>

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
            {cargandoFinanzas ? (
              <ActivityIndicator
                size="small"
                color={theme.primary}
                style={styles.loader}
              />
            ) : metodosResumen.length === 0 ? (
              <Text
                style={{
                  color: theme.textMuted,
                  fontStyle: "italic",
                  marginBottom: 12,
                  marginTop: 8,
                }}
              >
                No hay registros de ingresos o egresos por método de pago.
              </Text>
            ) : (
              <>
                <View style={styles.tabsContainer}>
                  {metodosResumen.map((item) => {
                    const activo = item.metodo === metodoSeleccionado;
                    return (
                      <Pressable
                        key={item.metodo}
                        style={[
                          styles.tabButton,
                          {
                            borderColor: activo ? theme.primary : theme.border,
                            backgroundColor: activo
                              ? theme.primary + "15"
                              : theme.bgSecondary,
                          },
                        ]}
                        onPress={() => setMetodoSeleccionado(item.metodo)}
                      >
                        <Ionicons
                          name={getMetodoIcon(item.metodo)}
                          size={14}
                          color={activo ? theme.primary : theme.textMuted}
                        />
                        <Text
                          style={[
                            styles.tabText,
                            { color: activo ? theme.primary : theme.textMuted },
                          ]}
                        >
                          {item.metodo}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {resumenActual && (
                  <View
                    style={[
                      styles.cardResumen,
                      {
                        backgroundColor: theme.bgSecondary,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    {/* Ingresos Totales (Icono de tendencia alcista verde) */}
                    <View style={styles.filaMétrica}>
                      <View style={styles.metricaLabelContainer}>
                        <Ionicons
                          name="trending-up"
                          size={16}
                          color="#10B981"
                        />
                        <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                          Ingresos Totales:
                        </Text>
                      </View>
                      <Text style={[styles.valorMétrica, { color: "#10B981" }]}>
                        + {resumenActual.totalIngresos.toFixed(2)} Bs
                      </Text>
                    </View>

                    {/* Egresos Totales (Icono de tendencia bajista rojo) */}
                    <View style={styles.filaMétrica}>
                      <View style={styles.metricaLabelContainer}>
                        <Ionicons
                          name="trending-down"
                          size={16}
                          color="#EF4444"
                        />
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

                    {/* Balance Neto */}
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
                )}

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
                      <Text
                        style={[styles.qrTitle, { color: theme.textPrimary }]}
                      >
                        Código QR de Cobros
                      </Text>
                    </View>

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
                        <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                          No se ha configurado un QR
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
              </>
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
    marginBottom: 8,
    marginTop: 6,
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
    marginBottom: 12,
  },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cardResumen: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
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
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  qrTitle: {
    fontSize: 13,
    fontWeight: "700",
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
    padding: 10,
  },
  botonQr: {
    paddingHorizontal: 16,
    paddingVertical: 8,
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
    fontSize: 12,
    fontWeight: "700",
  },
});
