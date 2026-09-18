// src/components/forms/FormularioFilamento.tsx
import type { NuevoFilamento } from "@/features/inventario/types";
import { formatToDbDate } from "@/utils/date";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type MaterialFilamentoUI = "PLA" | "PETG" | "ABS" | "TPU" | "Resina";
type AcabadoFilamento =
  | "Standard"
  | "Silk"
  | "Matte"
  | "Transparente"
  | "Glitter"
  | "Mármol";

const MATERIALES: MaterialFilamentoUI[] = [
  "PLA",
  "PETG",
  "ABS",
  "TPU",
  "Resina",
];

const ACABADOS: AcabadoFilamento[] = [
  "Standard",
  "Silk",
  "Matte",
  "Transparente",
  "Glitter",
  "Mármol",
];

// Muestras rápidas (Swatches) inspiradas en filamentos reales del mercado 3D
const SWATCHES_FILAMENTOS = [
  { nombre: "Negro Mate", hex: "#111111", acabado: "Matte" },
  { nombre: "Blanco Puro", hex: "#FFFFFF", acabado: "Standard" },
  { nombre: "Gris Industrial", hex: "#6B7280", acabado: "Standard" },
  { nombre: "Silk Gold", hex: "#D4AF37", acabado: "Silk" },
  { nombre: "Silk Silver", hex: "#C0C0C0", acabado: "Silk" },
  { nombre: "Rojo Fuego", hex: "#DC2626", acabado: "Standard" },
  { nombre: "Azul Rey", hex: "#2563EB", acabado: "Standard" },
  { nombre: "Verde Neón", hex: "#39FF14", acabado: "Standard" },
  { nombre: "Cobre", hex: "#B87333", acabado: "Silk" },
  { nombre: "Amarillo Solar", hex: "#F59E0B", acabado: "Standard" },
];

// ---------------------------------------------------------------------
// HELPERS DE SANITIZACIÓN EN TIEMPO REAL
// ---------------------------------------------------------------------
const sanitizeInteger = (value: string, maxVal?: number): string => {
  const clean = value.replace(/[^0-9]/g, "");
  if (!clean) return "";
  const num = parseInt(clean, 10);
  if (maxVal !== undefined && num > maxVal) return String(maxVal);
  return String(num);
};

const sanitizeDecimal = (value: string): string => {
  let clean = value.replace(/[^0-9.]/g, "");
  const parts = clean.split(".");
  if (parts.length > 2) {
    clean = `${parts[0]}.${parts.slice(1).join("")}`;
  }
  return clean;
};

export function FormularioFilamento({
  visible,
  theme,
  onClose,
  onGuardar,
}: {
  visible: boolean;
  theme: any;
  onClose: () => void;
  onGuardar: (
    f: NuevoFilamento & { imagenUrl: string },
  ) => void | Promise<void>;
}) {
  const [marca, setMarca] = useState("");
  const [tipo, setTipo] = useState<MaterialFilamentoUI>("PLA");
  const [nombreColor, setNombreColor] = useState("");
  const [colorHex, setColorHex] = useState("#2563EB");
  const [acabado, setAcabado] = useState<AcabadoFilamento>("Standard");

  const [stockGramos, setStockGramos] = useState("");
  const [costoCompra, setCostoCompra] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [umbralBajoStock, setUmbralBajoStock] = useState("");

  const [guardando, setGuardando] = useState(false);
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [imagenSeleccionada, setImagenSeleccionada] = useState<string | null>(
    null,
  );

  // Control del Modal Selector de Color Avanzado
  const [modalColorVisible, setModalColorVisible] = useState(false);
  const [hexPersonalizado, setHexPersonalizado] = useState("");

  // ---------------------------------------------------------------------
  // SELECCIÓN DE IMAGEN DESDE GALERÍA
  // ---------------------------------------------------------------------
  const seleccionarImagenGaleria = async () => {
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) {
      Alert.alert(
        "Permiso denegado",
        "Se necesitan permisos de acceso a la galería para seleccionar una imagen.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImagenSeleccionada(result.assets[0].uri);
      if (errores.imagen) setErrores((prev) => ({ ...prev, imagen: "" }));
    }
  };

  const validarFormulario = (): boolean => {
    const nuevosErrores: Record<string, string> = {};
    const stockNum = Number(stockGramos);
    const umbralNum = Number(umbralBajoStock);
    const costoNum = Number(costoCompra);

    if (!imagenSeleccionada) {
      nuevosErrores.imagen = "Subir una imagen del filamento";
    }
    if (!marca.trim()) nuevosErrores.marca = "Escriba el nombre de la marca";
    if (!nombreColor.trim())
      nuevosErrores.color = "Escriba o seleccione el color";

    if (!stockGramos) {
      nuevosErrores.stock = "Ingrese el stock inicial";
    } else if (isNaN(stockNum) || stockNum <= 0) {
      nuevosErrores.stock = "El stock debe ser mayor a 0g";
    } else if (stockNum > 1000) {
      nuevosErrores.stock = "El stock no puede superar los 1000g";
    }

    const maxUmbralPermitido = stockNum > 0 ? stockNum * 0.8 : 0;
    if (!umbralBajoStock) {
      nuevosErrores.umbral = "Ingrese la alerta de stock";
    } else if (stockNum > 0 && umbralNum > maxUmbralPermitido) {
      nuevosErrores.umbral = `No puede superar el 80% del stock (${Math.floor(maxUmbralPermitido)}g)`;
    }

    if (!costoCompra) {
      nuevosErrores.costo = "Ingrese el costo de compra";
    } else if (isNaN(costoNum) || costoNum <= 0) {
      nuevosErrores.costo = "Ingrese un valor válido";
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const limpiarYCerrar = () => {
    setMarca("");
    setTipo("PLA");
    setNombreColor("");
    setColorHex("#2563EB");
    setAcabado("Standard");
    setStockGramos("");
    setCostoCompra("");
    setProveedor("");
    setUmbralBajoStock("");
    setIntentoGuardar(false);
    setErrores({});
    setImagenSeleccionada(null);
    onClose();
  };

  const guardar = async () => {
    setIntentoGuardar(true);
    const esValido = validarFormulario();

    if (!esValido || guardando) return;

    // Combinamos nombre comercial con el acabado para mayor claridad profesional
    const nombreColorCompleto = `${nombreColor.trim()} (${acabado})`;

    const nuevo = {
      marca: marca.trim(),
      tipo,
      color: nombreColorCompleto,
      colorHex: colorHex || "#2563EB",
      capacidadRolloGramos: 1000,
      costoCompra: Number(costoCompra),
      stockGramos: Number(stockGramos),
      umbralBajoStock: Number(umbralBajoStock),
      fechaCompra: formatToDbDate(new Date()),
      proveedor: proveedor.trim() || "—",
      imagenUrl: imagenSeleccionada!,
    };

    try {
      setGuardando(true);
      await onGuardar(nuevo);
      limpiarYCerrar();
    } catch (e) {
      Alert.alert(
        "Error al guardar",
        e instanceof Error ? e.message : "No se pudo guardar el filamento.",
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={limpiarYCerrar}
    >
      <Pressable style={styles.overlay} onPress={limpiarYCerrar}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.bgPrimary }]}
          onPress={(e) => e.stopPropagation()}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.handle} />
            <View style={styles.headerRow}>
              <Ionicons name="layers-outline" size={20} color={theme.primary} />
              <Text style={[styles.titulo, { color: theme.textPrimary }]}>
                Nuevo Filamento
              </Text>
            </View>

            {/* SELECCIÓN Y PREVISUALIZACIÓN DE IMAGEN */}
            <Campo
              theme={theme}
              label="Imagen del filamento (Obligatorio)"
              icon="image-outline"
              error={intentoGuardar ? errores.imagen : ""}
            >
              <View style={styles.seccionImagenes}>
                {imagenSeleccionada ? (
                  <View style={styles.previewContainer}>
                    <Image
                      source={{ uri: imagenSeleccionada }}
                      style={styles.imgPreview}
                    />
                    <TouchableOpacity
                      style={styles.quitarImgBtn}
                      onPress={() => setImagenSeleccionada(null)}
                    >
                      <Ionicons name="close-circle" size={24} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.cargarImgBtn,
                      {
                        borderColor:
                          intentoGuardar && errores.imagen
                            ? theme.danger || "#EF4444"
                            : theme.primary,
                      },
                    ]}
                    onPress={seleccionarImagenGaleria}
                  >
                    <Ionicons
                      name="images-outline"
                      size={18}
                      color={
                        intentoGuardar && errores.imagen
                          ? theme.danger || "#EF4444"
                          : theme.primary
                      }
                    />
                    <Text
                      style={[
                        styles.cargarImgText,
                        {
                          color:
                            intentoGuardar && errores.imagen
                              ? theme.danger || "#EF4444"
                              : theme.primary,
                        },
                      ]}
                    >
                      Subir foto del rollo (JPG, PNG)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </Campo>

            {/* MARCA */}
            <Campo
              theme={theme}
              label="Marca"
              icon="pricetag-outline"
              error={intentoGuardar ? errores.marca : ""}
            >
              <TextInput
                style={[
                  styles.input,
                  {
                    color: theme.textPrimary,
                    borderColor:
                      intentoGuardar && errores.marca
                        ? theme.danger || "#EF4444"
                        : theme.bgSecondary,
                  },
                ]}
                value={marca}
                onChangeText={(v) => {
                  setMarca(v);
                  if (errores.marca)
                    setErrores((prev) => ({ ...prev, marca: "" }));
                }}
                placeholder="Ej. Polymaker, eSun, Prusament..."
                placeholderTextColor={theme.textSecondary}
              />
            </Campo>

            {/* MATERIAL */}
            <Campo theme={theme} label="Material Base" icon="cube-outline">
              <View style={styles.chipsRow}>
                {MATERIALES.map((m) => (
                  <Chip
                    key={m}
                    label={m}
                    activo={tipo === m}
                    theme={theme}
                    onPress={() => setTipo(m)}
                  />
                ))}
              </View>
            </Campo>

            {/* COLOR Y ACABADO (ESTRATEGIA PROFESIONAL 3D) */}
            <Campo
              theme={theme}
              label="Color Comercial y Tono Visual"
              icon="color-palette-outline"
              error={intentoGuardar ? errores.color : ""}
            >
              <TouchableOpacity
                style={[
                  styles.selectorColorBtn,
                  {
                    backgroundColor: theme.bgSecondary,
                    borderColor:
                      intentoGuardar && errores.color
                        ? theme.danger || "#EF4444"
                        : theme.bgSecondary,
                  },
                ]}
                onPress={() => setModalColorVisible(true)}
              >
                <View
                  style={[
                    styles.colorPreviewCirculo,
                    { backgroundColor: colorHex },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.textoBtnColorPrincipal,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {nombreColor
                      ? nombreColor
                      : "Seleccionar color y muestra..."}
                  </Text>
                  <Text
                    style={[
                      styles.textoBtnColorSecundario,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Acabado: {acabado} • HEX: {colorHex}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={theme.textSecondary}
                />
              </TouchableOpacity>
            </Campo>

            {/* ACABADO / TEXTURA DEL FILAMENTO */}
            <Campo
              theme={theme}
              label="Acabado del Filamento"
              icon="sparkles-outline"
            >
              <View style={styles.chipsRow}>
                {ACABADOS.map((a) => (
                  <Chip
                    key={a}
                    label={a}
                    activo={acabado === a}
                    theme={theme}
                    onPress={() => setAcabado(a)}
                  />
                ))}
              </View>
            </Campo>

            {/* STOCK INICIAL Y COSTO */}
            <View style={styles.filaDoble}>
              <Campo
                theme={theme}
                label="Stock inicial"
                icon="scale-outline"
                flex
                error={intentoGuardar ? errores.stock : ""}
              >
                <InputConUnidad
                  theme={theme}
                  value={stockGramos}
                  onChangeText={(v) => {
                    setStockGramos(sanitizeInteger(v, 1000));
                    if (errores.stock)
                      setErrores((prev) => ({ ...prev, stock: "" }));
                  }}
                  unidad="g"
                  keyboardType="number-pad"
                  placeholder="Máx 1000"
                  hasError={intentoGuardar && Boolean(errores.stock)}
                />
              </Campo>

              <Campo
                theme={theme}
                label="Costo por rollo"
                icon="cash-outline"
                flex
                error={intentoGuardar ? errores.costo : ""}
              >
                <InputConUnidad
                  theme={theme}
                  value={costoCompra}
                  onChangeText={(v) => {
                    setCostoCompra(sanitizeDecimal(v));
                    if (errores.costo)
                      setErrores((prev) => ({ ...prev, costo: "" }));
                  }}
                  unidad="Bs"
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  hasError={intentoGuardar && Boolean(errores.costo)}
                />
              </Campo>
            </View>

            {/* ALERTA Y PROVEEDOR */}
            <View style={styles.filaDoble}>
              <Campo
                theme={theme}
                label="Alerta bajo stock"
                icon="warning-outline"
                flex
                error={intentoGuardar ? errores.umbral : ""}
              >
                <InputConUnidad
                  theme={theme}
                  value={umbralBajoStock}
                  onChangeText={(v) => {
                    setUmbralBajoStock(sanitizeInteger(v));
                    if (errores.umbral)
                      setErrores((prev) => ({ ...prev, umbral: "" }));
                  }}
                  unidad="g"
                  keyboardType="number-pad"
                  placeholder="Ej. 200"
                  hasError={intentoGuardar && Boolean(errores.umbral)}
                />
              </Campo>

              <Campo
                theme={theme}
                label="Proveedor (opcional)"
                icon="business-outline"
                flex
              >
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: theme.textPrimary,
                      borderColor: theme.bgSecondary,
                    },
                  ]}
                  value={proveedor}
                  onChangeText={setProveedor}
                  placeholder="Ej. Import3D"
                  placeholderTextColor={theme.textSecondary}
                />
              </Campo>
            </View>

            {/* BOTÓN GUARDAR */}
            <TouchableOpacity
              style={[styles.guardarBtn, { backgroundColor: theme.primary }]}
              disabled={guardando}
              onPress={guardar}
            >
              <Text style={styles.guardarBtnText}>
                {guardando ? "Guardando..." : "Guardar filamento"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelarBtn}
              onPress={limpiarYCerrar}
            >
              <Text
                style={[styles.cancelarBtnText, { color: theme.textSecondary }]}
              >
                Cancelar
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>

      {/* MODAL INTERACTIVO DE SELECCIÓN DE COLOR & SWATCHES */}
      <Modal
        visible={modalColorVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalColorVisible(false)}
      >
        <View style={styles.modalColorOverlay}>
          <View
            style={[
              styles.modalColorContent,
              { backgroundColor: theme.bgPrimary },
            ]}
          >
            <View style={styles.headerRowModal}>
              <Text style={[styles.tituloModal, { color: theme.textPrimary }]}>
                Seleccionar Color 3D
              </Text>
              <TouchableOpacity onPress={() => setModalColorVisible(false)}>
                <Ionicons name="close" size={22} color={theme.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text
              style={[styles.subLabelModal, { color: theme.textSecondary }]}
            >
              Muestras rápidas comerciales:
            </Text>
            <View style={styles.swatchesGrid}>
              {SWATCHES_FILAMENTOS.map((swatch, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.swatchItem,
                    { backgroundColor: swatch.hex },
                    colorHex === swatch.hex && styles.swatchActivo,
                  ]}
                  onPress={() => {
                    setNombreColor(swatch.nombre);
                    setColorHex(swatch.hex);
                    setAcabado(swatch.acabado as AcabadoFilamento);
                    setModalColorVisible(false);
                  }}
                />
              ))}
            </View>

            <Text
              style={[
                styles.subLabelModal,
                { color: theme.textSecondary, marginTop: 16 },
              ]}
            >
              O personaliza el nombre y código HEX:
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.bgSecondary,
                  marginBottom: 10,
                },
              ]}
              placeholder="Nombre comercial (Ej. Galaxy Blue)"
              placeholderTextColor={theme.textSecondary}
              value={nombreColor}
              onChangeText={setNombreColor}
            />
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.bgSecondary,
                  marginBottom: 16,
                },
              ]}
              placeholder="Código HEX (Ej. #3B82F6)"
              placeholderTextColor={theme.textSecondary}
              value={hexPersonalizado}
              onChangeText={(v) => {
                setHexPersonalizado(v);
                if (/^#?([0-9A-F]{3}){1,2}$/i.test(v)) {
                  setColorHex(v.startsWith("#") ? v : `#${v}`);
                }
              }}
            />

            <TouchableOpacity
              style={[
                styles.guardarBtn,
                { backgroundColor: theme.primary, marginTop: 0 },
              ]}
              onPress={() => setModalColorVisible(false)}
            >
              <Text style={styles.guardarBtnText}>Confirmar Color</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

function InputConUnidad({
  theme,
  value,
  onChangeText,
  unidad,
  keyboardType = "default",
  placeholder,
  hasError,
}: {
  theme: any;
  value: string;
  onChangeText: (text: string) => void;
  unidad: string;
  keyboardType?: "default" | "number-pad" | "decimal-pad" | "numeric";
  placeholder?: string;
  hasError?: boolean;
}) {
  return (
    <View
      style={[
        styles.inputUnidadContainer,
        {
          borderColor: hasError ? theme.danger || "#EF4444" : theme.bgSecondary,
        },
      ]}
    >
      <TextInput
        style={[styles.inputUnidadText, { color: theme.textPrimary }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
      />
      <Text style={[styles.unidadText, { color: theme.textSecondary }]}>
        {unidad}
      </Text>
    </View>
  );
}

function Campo({
  theme,
  label,
  icon,
  children,
  flex,
  error,
}: {
  theme: any;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children: React.ReactNode;
  flex?: boolean;
  error?: string;
}) {
  return (
    <View style={[styles.campo, flex && { flex: 1 }]}>
      <View style={styles.labelRow}>
        {icon && <Ionicons name={icon} size={13} color={theme.textSecondary} />}
        <Text style={[styles.campoLabel, { color: theme.textSecondary }]}>
          {label}
        </Text>
      </View>
      {children}
      {Boolean(error) && (
        <View style={styles.errorRow}>
          <Ionicons
            name="alert-circle-outline"
            size={12}
            color={theme.danger || "#EF4444"}
          />
          <Text
            style={[styles.errorText, { color: theme.danger || "#EF4444" }]}
          >
            {error}
          </Text>
        </View>
      )}
    </View>
  );
}

function Chip({
  label,
  activo,
  theme,
  onPress,
}: {
  label: string;
  activo: boolean;
  theme: any;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: activo ? theme.primary : theme.bgSecondary },
      ]}
    >
      <Text
        style={{
          color: activo ? "#fff" : theme.textSecondary,
          fontSize: 12.5,
          fontWeight: "700",
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "92%",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#00000022",
    alignSelf: "center",
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 18,
  },
  titulo: { fontSize: 18, fontWeight: "800" },

  campo: { marginBottom: 14, gap: 4 },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  campoLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
  },

  selectorColorBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  colorPreviewCirculo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.15)",
  },
  textoBtnColorPrincipal: {
    fontSize: 14,
    fontWeight: "700",
  },
  textoBtnColorSecundario: {
    fontSize: 11.5,
    fontWeight: "500",
  },

  seccionImagenes: {
    marginTop: 4,
  },
  cargarImgBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  cargarImgText: {
    fontSize: 13,
    fontWeight: "700",
  },
  previewContainer: {
    position: "relative",
    width: 100,
    height: 100,
    borderRadius: 12,
    overflow: "hidden",
    alignSelf: "center",
  },
  imgPreview: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  quitarImgBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },

  inputUnidadContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  inputUnidadText: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14.5,
  },
  unidadText: {
    fontSize: 13,
    fontWeight: "700",
    marginLeft: 4,
  },

  filaDoble: { flexDirection: "row", gap: 10 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },

  guardarBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  guardarBtnText: { fontSize: 14.5, fontWeight: "700", color: "#fff" },
  cancelarBtn: { alignItems: "center", paddingVertical: 12 },
  cancelarBtnText: { fontSize: 13, fontWeight: "600" },

  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  errorText: {
    fontSize: 11,
    fontWeight: "600",
  },

  // Modal Color Styles
  modalColorOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalColorContent: {
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  headerRowModal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  tituloModal: {
    fontSize: 16,
    fontWeight: "800",
  },
  subLabelModal: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  swatchesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  swatchItem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
  },
  swatchActivo: {
    borderWidth: 3,
    borderColor: "#3B82F6",
  },
});
