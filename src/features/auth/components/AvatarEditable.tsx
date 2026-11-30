import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { obtenerIniciales } from "../utils/perfil";

interface Props {
  uri: string | null;
  nombre: string;
  procesando: boolean;
  onPress: () => void;
  size?: number;
}

export function AvatarEditable({
  uri,
  nombre,
  procesando,
  onPress,
  size = 96,
}: Props) {
  const { theme } = useTheme();
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    setFallo(false);
  }, [uri]);

  const radius = size / 2;
  const mostrarImagen = !!uri && !fallo;

  return (
    <Pressable
      onPress={onPress}
      disabled={procesando}
      accessibilityRole="button"
      accessibilityLabel="Cambiar foto de perfil"
      style={{ width: size, height: size }}
    >
      {mostrarImagen ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: radius }}
          onError={() => setFallo(true)}
        />
      ) : (
        <View
          style={[
            styles.iniciales,
            {
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: theme.primary,
            },
          ]}
        >
          <Text style={[styles.inicialesTexto, { fontSize: size * 0.36 }]}>
            {obtenerIniciales(nombre)}
          </Text>
        </View>
      )}

      {procesando && (
        <View style={[styles.overlay, { borderRadius: radius }]}>
          <ActivityIndicator color="#FFF" />
        </View>
      )}

      <View
        style={[
          styles.badge,
          { backgroundColor: theme.primary, borderColor: theme.bgSurface },
        ]}
      >
        <Ionicons name="camera" size={16} color="#FFF" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iniciales: { alignItems: "center", justifyContent: "center" },
  inicialesTexto: { color: "#FFF", fontWeight: "700" },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    padding: 7,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
