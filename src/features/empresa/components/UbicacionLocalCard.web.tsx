import React from "react";
import {
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { extraerCoordenadas } from "../utils/ubicacion";

// Ajusta estas props para que coincidan exactamente con las de tu UbicacionLocalCard.tsx
interface Props {
  urlUbicacion?: string;
  direccion?: string;
  latitud?: number;
  longitud?: number;
}

export function UbicacionLocalCard({
  urlUbicacion,
  direccion,
  latitud,
  longitud,
}: Props) {
  // Si usas extraerCoordenadas en tu componente original, lo aprovechamos aquí también
  const coords = urlUbicacion ? extraerCoordenadas(urlUbicacion) : null;
  const lat = latitud ?? coords?.latitude;
  const lng = longitud ?? coords?.longitude;

  const tieneCoordenadas = typeof lat === "number" && typeof lng === "number";
  const mapsUrl = tieneCoordenadas
    ? `https://www.google.com/maps?q=${lat},${lng}`
    : urlUbicacion;

  const embedUrl = tieneCoordenadas
    ? `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`
    : null;

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>Ubicación del Taller</Text>

      {direccion ? <Text style={styles.direccion}>{direccion}</Text> : null}

      {embedUrl ? (
        <View style={styles.mapaContainer}>
          <iframe
            src={embedUrl}
            width="100%"
            height="220"
            style={{ border: 0, borderRadius: 8 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Ubicación del taller"
          />
        </View>
      ) : (
        <View style={styles.sinMapa}>
          <Text style={styles.sinMapaTexto}>
            No hay coordenadas configuradas para previsualizar el mapa.
          </Text>
        </View>
      )}

      {mapsUrl ? (
        <TouchableOpacity
          style={styles.boton}
          onPress={() => Linking.openURL(mapsUrl)}
        >
          <Text style={styles.botonTexto}>Abrir en Google Maps</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    gap: 10,
  },
  titulo: {
    fontSize: 16,
    fontWeight: "600",
    color: "#18181b",
  },
  direccion: {
    fontSize: 14,
    color: "#52525b",
  },
  mapaContainer: {
    width: "100%",
    height: 220,
    overflow: "hidden",
    borderRadius: 8,
  },
  sinMapa: {
    padding: 16,
    backgroundColor: "#f4f4f5",
    borderRadius: 8,
    alignItems: "center",
  },
  sinMapaTexto: {
    fontSize: 13,
    color: "#71717a",
  },
  boton: {
    backgroundColor: "#2563eb",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  botonTexto: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
});
