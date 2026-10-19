import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  buscarDireccion,
  obtenerUbicacionActual,
} from "../services/ubicacionService";
import type { Coordenadas } from "../types";
import {
  COORDENADAS_SUCRE,
  extraerCoordenadas,
  formatearCoordenadas,
} from "../utils/ubicacion";

interface Props {
  visible: boolean;
  ubicacionActual: string | null;
  guardando: boolean;
  onConfirmar: (coords: Coordenadas) => void;
  onCerrar: () => void;
}

export function UbicacionPickerModal({
  visible,
  ubicacionActual,
  guardando,
  onConfirmar,
  onCerrar,
}: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const coordsActuales = useMemo(
    () => extraerCoordenadas(ubicacionActual),
    [ubicacionActual],
  );
  const centroInicial = coordsActuales ?? COORDENADAS_SUCRE;

  const [marcador, setMarcador] = useState<Coordenadas | null>(coordsActuales);
  const [consulta, setConsulta] = useState("");
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (visible) {
      setMarcador(coordsActuales);
      setConsulta("");
    }
  }, [visible, coordsActuales]);

  const moverCamara = (c: Coordenadas, delta = 0.005) =>
    mapRef.current?.animateToRegion(
      { ...c, latitudeDelta: delta, longitudeDelta: delta },
      500,
    );

  const handleBuscar = async () => {
    const texto = consulta.trim();
    if (!texto) return;
    setBuscando(true);
    try {
      const encontrado = await buscarDireccion(texto);
      if (!encontrado) {
        Alert.alert(
          "Sin resultados",
          "No se encontró esa dirección. Prueba con otro nombre o toca el mapa.",
        );
        return;
      }
      setMarcador(encontrado);
      moverCamara(encontrado);
    } catch {
      Alert.alert("Error", "No se pudo realizar la búsqueda.");
    } finally {
      setBuscando(false);
    }
  };

  const handleMiUbicacion = async () => {
    try {
      const actual = await obtenerUbicacionActual();
      setMarcador(actual);
      moverCamara(actual);
    } catch (e: any) {
      Alert.alert(
        "Ubicación",
        e?.message ?? "No se pudo obtener tu ubicación.",
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCerrar}>
      <View style={[styles.container, { backgroundColor: theme.bgPrimary }]}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
          initialRegion={{
            ...centroInicial,
            latitudeDelta: coordsActuales ? 0.005 : 0.05,
            longitudeDelta: coordsActuales ? 0.005 : 0.05,
          }}
          onPress={(e) => setMarcador(e.nativeEvent.coordinate)}
          showsUserLocation
        >
          {marcador && (
            <Marker
              coordinate={marcador}
              draggable
              onDragEnd={(e) => setMarcador(e.nativeEvent.coordinate)}
            />
          )}
        </MapView>

        {/* Barra superior: cerrar + búsqueda */}
        <View style={[styles.topBar, { top: insets.top + 8 }]}>
          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: theme.bgSurface, borderColor: theme.border },
            ]}
            onPress={onCerrar}
          >
            <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
          </TouchableOpacity>

          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.bgSurface, borderColor: theme.border },
            ]}
          >
            <TextInput
              style={[styles.searchInput, { color: theme.textPrimary }]}
              value={consulta}
              onChangeText={setConsulta}
              placeholder="Buscar dirección o lugar..."
              placeholderTextColor={theme.textMuted}
              returnKeyType="search"
              onSubmitEditing={handleBuscar}
            />
            {buscando ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : (
              <TouchableOpacity onPress={handleBuscar}>
                <Ionicons name="search" size={20} color={theme.primary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Mi ubicación */}
        <TouchableOpacity
          style={[
            styles.iconBtn,
            styles.fabLocate,
            {
              bottom: insets.bottom + 130,
              backgroundColor: theme.bgSurface,
              borderColor: theme.border,
            },
          ]}
          onPress={handleMiUbicacion}
        >
          <Ionicons name="locate" size={20} color={theme.primary} />
        </TouchableOpacity>

        {/* Panel inferior */}
        <View
          style={[
            styles.bottomPanel,
            {
              paddingBottom: insets.bottom + 16,
              backgroundColor: theme.bgSurface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            {marcador
              ? formatearCoordenadas(marcador)
              : "Toca el mapa o busca una dirección para marcar el local"}
          </Text>

          <TouchableOpacity
            style={[
              styles.btnConfirmar,
              {
                backgroundColor: theme.primary,
                opacity: marcador && !guardando ? 1 : 0.5,
              },
            ]}
            disabled={!marcador || guardando}
            onPress={() => marcador && onConfirmar(marcador)}
          >
            {guardando ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                <Text style={styles.btnConfirmarText}>
                  Confirmar ubicación del local
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 21,
    paddingHorizontal: 14,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  fabLocate: { position: "absolute", right: 12 },
  bottomPanel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  hint: { fontSize: 13, textAlign: "center", fontWeight: "500" },
  btnConfirmar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
  },
  btnConfirmarText: { color: "#FFF", fontSize: 14, fontWeight: "700" },
});
