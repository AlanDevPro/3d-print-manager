import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import { extraerCoordenadas } from "../utils/ubicacion";

interface Props {
  ubicacionUrl: string | null;
  ocupado: boolean;
  onUsarUbicacionActual: () => void;
  onElegirEnMapa: () => void;
}

export function UbicacionLocalCard({
  ubicacionUrl,
  ocupado,
  onUsarUbicacionActual,
  onElegirEnMapa,
}: Props) {
  const { theme } = useTheme();
  const [opcionesVisibles, setOpcionesVisibles] = useState(false);

  const coords = useMemo(
    () => extraerCoordenadas(ubicacionUrl),
    [ubicacionUrl],
  );
  const tieneUbicacion = !!ubicacionUrl?.trim();

  // Coordenadas por defecto (ej. Sucre, Bolivia) en caso de que el enlace no tenga lat/lng exactas
  const initialRegion = coords
    ? {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.003,
        longitudeDelta: 0.003,
      }
    : {
        latitude: -19.0333,
        longitude: -65.2627,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        Ubicación del local
      </Text>

      {tieneUbicacion ? (
        <View
          style={[
            styles.ubicacionCard,
            {
              backgroundColor: theme.bgSecondary || "#F8F9FA",
              borderColor: theme.border,
            },
          ]}
        >
          {/* Contenedor del Mapa Interactivo y Ampliado */}
          <View style={[styles.mapContainer, { borderColor: theme.border }]}>
            <MapView
              style={styles.mapPreview}
              initialRegion={initialRegion}
              region={
                coords
                  ? {
                      ...initialRegion,
                      latitude: coords.latitude,
                      longitude: coords.longitude,
                    }
                  : undefined
              }
              // Habilitamos la interacción completa del usuario
              scrollEnabled={true}
              zoomEnabled={true}
              pitchEnabled={true}
              rotateEnabled={true}
            >
              {coords && (
                <Marker
                  coordinate={{
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                  }}
                  title="Ubicación del local"
                  description="Punto exacto registrado"
                />
              )}
            </MapView>
          </View>

          {/* Botones de acción inferiores */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.btnSecundario,
                { borderColor: theme.border, backgroundColor: theme.bgPrimary },
              ]}
              onPress={() => ubicacionUrl && Linking.openURL(ubicacionUrl)}
              activeOpacity={0.7}
            >
              <Ionicons name="map" size={14} color={theme.primary} />
              <Text
                style={[styles.btnSecundarioText, { color: theme.primary }]}
              >
                Ver en Google Maps
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.btnSecundario,
                { borderColor: theme.border, backgroundColor: theme.bgPrimary },
              ]}
              onPress={() => setOpcionesVisibles((v) => !v)}
              disabled={ocupado}
              activeOpacity={0.7}
            >
              <Ionicons name="create-outline" size={14} color={theme.primary} />
              <Text
                style={[styles.btnSecundarioText, { color: theme.primary }]}
              >
                Cambiar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.btnAgregar,
            {
              borderColor: theme.primary,
              backgroundColor: theme.bgSecondary || "transparent",
            },
          ]}
          onPress={() => setOpcionesVisibles((v) => !v)}
          disabled={ocupado}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={18} color={theme.primary} />
          <Text style={[styles.btnAgregarText, { color: theme.primary }]}>
            Agregar ubicación precisa del local
          </Text>
        </TouchableOpacity>
      )}

      {ocupado && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Procesando ubicación...
          </Text>
        </View>
      )}

      {opcionesVisibles && !ocupado && (
        <View style={styles.opciones}>
          <TouchableOpacity
            style={[styles.btnOpcion, { backgroundColor: theme.primary }]}
            onPress={() => {
              setOpcionesVisibles(false);
              onUsarUbicacionActual();
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="locate" size={18} color="#FFF" />
            <Text style={styles.btnOpcionText}>Me encuentro en el local</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.btnOpcion,
              {
                backgroundColor: theme.bgPrimary,
                borderWidth: 1.5,
                borderColor: theme.primary,
              },
            ]}
            onPress={() => {
              setOpcionesVisibles(false);
              onElegirEnMapa();
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="map-outline" size={18} color={theme.primary} />
            <Text style={[styles.btnOpcionText, { color: theme.primary }]}>
              No me encuentro en el local
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    width: "100%",
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  ubicacionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  mapContainer: {
    height: 210, // Mapa más amplio y cómodo para interactuar
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
  },
  mapPreview: {
    width: "100%",
    height: "100%",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  btnSecundario: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  btnSecundarioText: {
    fontSize: 12,
    fontWeight: "600",
  },
  btnAgregar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 12,
  },
  btnAgregarText: {
    fontSize: 13,
    fontWeight: "600",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  loadingText: {
    fontSize: 12,
  },
  opciones: {
    gap: 8,
    marginTop: 4,
  },
  btnOpcion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    paddingVertical: 12,
  },
  btnOpcionText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
  },
});
