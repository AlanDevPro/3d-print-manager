import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useItemsCotizados } from "../../hooks/useItemsCotizados";
import type {
  Categoria,
  Filamento,
  Impresora,
  ItemCotizado,
  NuevaPiezaStock,
} from "../../types";
import {
  esFechaISOValida,
  formatearMoneda,
  hoyISO,
} from "../../utils/formatters";
import {
  formatearGramos,
  formatearTiempo,
  nombreImpresora,
} from "../../utils/piezaFormat";
import { paleta, type AppTheme } from "../../utils/paleta";
import { ChipSelector, type OpcionChip } from "./ChipSelector";

type Props = {
  visible: boolean;
  theme: AppTheme;
  empresaId: string | null;
  idsItemsEnStock: string[];
  categorias: Categoria[];
  impresoras: Impresora[];
  filamentos: Filamento[];
  onCrearCategoria: (nombre: string) => Promise<Categoria>;
  onClose: () => void;
  onGuardar: (nueva: NuevaPiezaStock) => Promise<void>;
};

const aNumero = (v: string) => parseFloat(v.replace(",", "."));

export function FormularioPieza({
  visible,
  theme,
  empresaId,
  idsItemsEnStock,
  categorias,
  impresoras,
  filamentos,
  onCrearCategoria,
  onClose,
  onGuardar,
}: Props) {
  const c = paleta(theme);

  const [seleccionado, setSeleccionado] = useState<ItemCotizado | null>(null);
  const [nombre, setNombre] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [precio, setPrecio] = useState("0");
  const [costo, setCosto] = useState("0");
  const [peso, setPeso] = useState("0");
  const [tiempo, setTiempo] = useState("0");
  const [umbral, setUmbral] = useState("2");
  const [fecha, setFecha] = useState(hoyISO());
  const [notas, setNotas] = useState("");
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [impresoraId, setImpresoraId] = useState<string | null>(null);
  const [filamentoId, setFilamentoId] = useState<string | null>(null);
  const [mostrarNuevaCat, setMostrarNuevaCat] = useState(false);
  const [nuevaCat, setNuevaCat] = useState("");
  const [creandoCat, setCreandoCat] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const { termino, setTermino, items, buscando, error } = useItemsCotizados(
    empresaId,
    visible && !seleccionado,
  );

  const opcionesCategoria: OpcionChip[] = useMemo(
    () =>
      categorias.map((x) => ({ id: x.id, label: x.nombre, color: x.colorHex })),
    [categorias],
  );
  const opcionesImpresora: OpcionChip[] = useMemo(
    () =>
      impresoras.map((x) => ({
        id: x.id,
        label: nombreImpresora(x.marca, x.modelo),
      })),
    [impresoras],
  );
  const opcionesFilamento: OpcionChip[] = useMemo(
    () =>
      filamentos.map((x) => ({
        id: x.id,
        label: `${x.tipo} · ${x.color}`,
        color: x.colorHex,
      })),
    [filamentos],
  );

  // Reset al abrir
  useEffect(() => {
    if (visible) {
      setSeleccionado(null);
      setNombre("");
      setCantidad("1");
      setPrecio("0");
      setCosto("0");
      setPeso("0");
      setTiempo("0");
      setUmbral("2");
      setFecha(hoyISO());
      setNotas("");
      setCategoriaId(null);
      setImpresoraId(null);
      setFilamentoId(null);
      setMostrarNuevaCat(false);
      setNuevaCat("");
      setTermino("");
      setGuardando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const elegirItem = (item: ItemCotizado) => {
    const cant = item.cantidad > 0 ? item.cantidad : 1;
    const costoUnit = item.costoSubtotal / cant;

    setSeleccionado(item);
    setNombre(item.nombre);
    setCantidad(String(cant));
    setCosto(costoUnit.toFixed(2));
    setPrecio(costoUnit.toFixed(2));
    setPeso(String(Number((item.pesoGramos / cant).toFixed(1))));
    setTiempo(String(Number((item.tiempoImpresionHoras / cant).toFixed(2))));
    setImpresoraId(item.impresoraId);
    setFilamentoId(item.filamentoId);
  };

  const crearCategoria = async () => {
    const n = nuevaCat.trim();
    if (!n) return;
    try {
      setCreandoCat(true);
      const cat = await onCrearCategoria(n);
      setCategoriaId(cat.id);
      setNuevaCat("");
      setMostrarNuevaCat(false);
    } catch (e) {
      Alert.alert(
        "No se pudo crear la categoría",
        e instanceof Error ? e.message : "Intenta de nuevo.",
      );
    } finally {
      setCreandoCat(false);
    }
  };

  const guardar = async () => {
    if (!seleccionado) return;

    const cant = parseInt(cantidad, 10);
    const prec = aNumero(precio);
    const cost = aNumero(costo);
    const pes = aNumero(peso);
    const tmp = aNumero(tiempo);
    const umb = parseInt(umbral, 10);

    if (!nombre.trim())
      return Alert.alert("Falta el nombre", "Escribe el nombre de la pieza.");
    if (!Number.isFinite(cant) || cant < 1)
      return Alert.alert("Cantidad inválida", "La cantidad debe ser 1 o más.");
    if (!Number.isFinite(prec) || prec < 0)
      return Alert.alert("Precio inválido", "Ingresa un precio de venta válido.");
    if (!Number.isFinite(cost) || cost < 0)
      return Alert.alert("Costo inválido", "Ingresa un costo estimado válido.");
    if (!Number.isFinite(pes) || pes < 0)
      return Alert.alert("Peso inválido", "Ingresa los gramos por unidad.");
    if (!Number.isFinite(tmp) || tmp < 0)
      return Alert.alert("Tiempo inválido", "Ingresa las horas por unidad.");
    if (!Number.isFinite(umb) || umb < 0)
      return Alert.alert(
        "Umbral inválido",
        "El umbral de bajo stock debe ser 0 o más.",
      );
    if (fecha.trim() && !esFechaISOValida(fecha.trim()))
      return Alert.alert("Fecha inválida", "Usa el formato AAAA-MM-DD.");

    try {
      setGuardando(true);
      await onGuardar({
        cotizacionId: seleccionado.cotizacionId,
        cotizacionItemId: seleccionado.id,
        nombre: nombre.trim(),
        cantidad: cant,
        precioVenta: prec,
        umbralStockBajo: umb,
        categoriaId,
        impresoraId,
        filamentoId,
        pesoGramos: pes,
        tiempoImpresionHoras: tmp,
        costoEstimado: cost,
        fechaImpresion: fecha.trim() || null,
        imagenUrl: seleccionado.imagenUrl,
        notas: notas.trim() || null,
      });
    } finally {
      setGuardando(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: c.superficie, borderColor: c.borde, color: c.texto },
  ];

  const Miniatura = ({ url }: { url: string | null }) => (
    <View style={[styles.mini, { backgroundColor: c.fondo }]}>
      {url ? (
        <Image source={{ uri: url }} style={styles.miniImg} />
      ) : (
        <Ionicons name="cube-outline" size={22} color={c.textoSecundario} />
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.safe, { backgroundColor: c.fondo }]}>
        <View style={styles.cabecera}>
          <Text style={[styles.titulo, { color: c.texto }]}>
            {seleccionado ? "Datos del producto" : "Agregar al catálogo"}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={26} color={c.texto} />
          </Pressable>
        </View>

        {!seleccionado ? (
          <View style={styles.flex}>
            <Text style={[styles.ayuda, { color: c.textoSecundario }]}>
              Busca una pieza que ya cotizaste para agregarla a tu catálogo. Si
              no escribes nada, verás las más recientes.
            </Text>

            <View
              style={[
                styles.buscador,
                { backgroundColor: c.superficie, borderColor: c.borde },
              ]}
            >
              <Ionicons name="search" size={18} color={c.textoSecundario} />
              <TextInput
                value={termino}
                onChangeText={setTermino}
                placeholder="Nombre de la pieza cotizada"
                placeholderTextColor={c.textoSecundario}
                style={[styles.buscadorInput, { color: c.texto }]}
                autoCorrect={false}
              />
              {buscando && <ActivityIndicator size="small" color={c.primario} />}
            </View>

            {error ? (
              <Text style={[styles.vacio, { color: c.peligro }]}>{error}</Text>
            ) : null}

            <FlatList
              data={items}
              keyExtractor={(i) => i.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.lista}
              ListEmptyComponent={
                !buscando ? (
                  <Text style={[styles.vacio, { color: c.textoSecundario }]}>
                    No se encontraron piezas cotizadas.
                  </Text>
                ) : null
              }
              renderItem={({ item }) => {
                const yaEnStock = idsItemsEnStock.includes(item.id);
                return (
                  <Pressable
                    onPress={() => elegirItem(item)}
                    style={[
                      styles.itemFila,
                      { backgroundColor: c.superficie, borderColor: c.borde },
                    ]}
                  >
                    <Miniatura url={item.imagenUrl} />

                    <View style={styles.flex}>
                      <Text
                        numberOfLines={1}
                        style={[styles.itemNombre, { color: c.texto }]}
                      >
                        {item.nombre}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.itemSub, { color: c.textoSecundario }]}
                      >
                        {[
                          item.materialTipo,
                          item.impresoraModelo,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Sin material / impresora"}
                      </Text>
                      <Text
                        style={[styles.itemSub, { color: c.textoSecundario }]}
                      >
                        x{item.cantidad} · {item.pesoGramos} g ·{" "}
                        {item.tiempoImpresionHoras} h
                      </Text>
                    </View>

                    {yaEnStock && (
                      <View style={[styles.tag, { backgroundColor: c.alerta }]}>
                        <Text style={styles.tagTexto}>Ya en catálogo</Text>
                      </View>
                    )}
                  </Pressable>
                );
              }}
            />
          </View>
        ) : (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
            >
              <View
                style={[
                  styles.itemFila,
                  { backgroundColor: c.superficie, borderColor: c.borde },
                ]}
              >
                <Miniatura url={seleccionado.imagenUrl} />
                <View style={styles.flex}>
                  <Text
                    numberOfLines={1}
                    style={[styles.itemNombre, { color: c.texto }]}
                  >
                    {seleccionado.nombre}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.textoSecundario }]}>
                    Cotizado: {formatearMoneda(seleccionado.costoSubtotal)} ·{" "}
                    {formatearGramos(seleccionado.pesoGramos)} ·{" "}
                    {formatearTiempo(seleccionado.tiempoImpresionHoras)}
                  </Text>
                </View>
                <Pressable onPress={() => setSeleccionado(null)} hitSlop={8}>
                  <Text style={{ color: c.primario, fontWeight: "700" }}>
                    Cambiar
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.label, { color: c.textoSecundario }]}>
                Nombre del producto
              </Text>
              <TextInput
                value={nombre}
                onChangeText={setNombre}
                style={inputStyle}
                placeholderTextColor={c.textoSecundario}
              />

              <ChipSelector
                theme={theme}
                etiqueta="Categoría"
                opciones={opcionesCategoria}
                valor={categoriaId}
                onChange={setCategoriaId}
                vacio="Aún no tienes categorías. Crea la primera."
                extra={
                  mostrarNuevaCat ? (
                    <View style={styles.nuevaCatFila}>
                      <TextInput
                        value={nuevaCat}
                        onChangeText={setNuevaCat}
                        placeholder="Ej. Llaveros"
                        placeholderTextColor={c.textoSecundario}
                        style={[inputStyle, styles.flex]}
                        autoFocus
                      />
                      <Pressable
                        onPress={crearCategoria}
                        disabled={creandoCat}
                        style={[
                          styles.nuevaCatBtn,
                          { backgroundColor: c.primario },
                        ]}
                      >
                        {creandoCat ? (
                          <ActivityIndicator
                            size="small"
                            color={c.textoSobrePrimario}
                          />
                        ) : (
                          <Text
                            style={{
                              color: c.textoSobrePrimario,
                              fontWeight: "800",
                            }}
                          >
                            Crear
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => setMostrarNuevaCat(true)}
                      hitSlop={6}
                    >
                      <Text style={{ color: c.primario, fontWeight: "700" }}>
                        + Nueva categoría
                      </Text>
                    </Pressable>
                  )
                }
              />

              <View style={styles.dosCol}>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Cantidad en stock
                  </Text>
                  <TextInput
                    value={cantidad}
                    onChangeText={setCantidad}
                    keyboardType="number-pad"
                    style={inputStyle}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Umbral bajo stock
                  </Text>
                  <TextInput
                    value={umbral}
                    onChangeText={setUmbral}
                    keyboardType="number-pad"
                    style={inputStyle}
                  />
                </View>
              </View>

              <View style={styles.dosCol}>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Costo estimado (c/u)
                  </Text>
                  <TextInput
                    value={costo}
                    onChangeText={setCosto}
                    keyboardType="decimal-pad"
                    style={inputStyle}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Precio de venta (c/u)
                  </Text>
                  <TextInput
                    value={precio}
                    onChangeText={setPrecio}
                    keyboardType="decimal-pad"
                    style={inputStyle}
                  />
                </View>
              </View>

              <View style={styles.dosCol}>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Peso (g c/u)
                  </Text>
                  <TextInput
                    value={peso}
                    onChangeText={setPeso}
                    keyboardType="decimal-pad"
                    style={inputStyle}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.label, { color: c.textoSecundario }]}>
                    Tiempo (h c/u)
                  </Text>
                  <TextInput
                    value={tiempo}
                    onChangeText={setTiempo}
                    keyboardType="decimal-pad"
                    style={inputStyle}
                  />
                </View>
              </View>

              <ChipSelector
                theme={theme}
                etiqueta="Impresora"
                opciones={opcionesImpresora}
                valor={impresoraId}
                onChange={setImpresoraId}
                vacio="No hay impresoras registradas."
              />

              <ChipSelector
                theme={theme}
                etiqueta="Material / filamento"
                opciones={opcionesFilamento}
                valor={filamentoId}
                onChange={setFilamentoId}
                vacio="No hay filamentos registrados."
              />

              <Text style={[styles.label, { color: c.textoSecundario }]}>
                Fecha de impresión
              </Text>
              <TextInput
                value={fecha}
                onChangeText={setFecha}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={c.textoSecundario}
                style={inputStyle}
              />

              <Text style={[styles.label, { color: c.textoSecundario }]}>
                Notas
              </Text>
              <TextInput
                value={notas}
                onChangeText={setNotas}
                placeholder="Opcional"
                placeholderTextColor={c.textoSecundario}
                multiline
                style={[inputStyle, styles.notas]}
              />

              <Pressable
                onPress={guardar}
                disabled={guardando}
                style={[
                  styles.guardar,
                  { backgroundColor: c.primario, opacity: guardando ? 0.6 : 1 },
                ]}
              >
                {guardando ? (
                  <ActivityIndicator color={c.textoSobrePrimario} />
                ) : (
                  <Text style={styles.guardarTexto}>Guardar en catálogo</Text>
                )}
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  cabecera: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  titulo: { fontSize: 18, fontWeight: "800" },
  ayuda: { fontSize: 13, paddingHorizontal: 16, marginBottom: 10 },
  buscador: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  buscadorInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  lista: { padding: 16, gap: 10 },
  vacio: { textAlign: "center", marginTop: 24, fontSize: 13 },
  itemFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  mini: {
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  miniImg: { width: "100%", height: "100%" },
  itemNombre: { fontSize: 14, fontWeight: "700" },
  itemSub: { fontSize: 12, marginTop: 1 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tagTexto: { color: "#fff", fontSize: 10, fontWeight: "700" },
  form: { padding: 16, gap: 8, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: "600", marginTop: 6 },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  notas: { height: 80, paddingTop: 10, textAlignVertical: "top" },
  dosCol: { flexDirection: "row", gap: 12 },
  nuevaCatFila: { flexDirection: "row", gap: 8, alignItems: "center" },
  nuevaCatBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  guardar: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  guardarTexto: { color: "#fff", fontSize: 15, fontWeight: "800" },
});