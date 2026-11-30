// src/features/auth/components/AvatarActionSheet.tsx
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  visible: boolean;
  tieneAvatar: boolean;
  onElegirGaleria: () => void;
  onTomarFoto: () => void;
  onEliminar: () => void;
  onCerrar: () => void;
}

/**
 * Hoja inferior (overlay, no Modal nativo) para evitar conflictos con el selector
 * de imágenes en iOS al cerrarse y abrir la cámara/galería.
 */
export function AvatarActionSheet({
  visible,
  tieneAvatar,
  onElegirGaleria,
  onTomarFoto,
  onEliminar,
  onCerrar,
}: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const progreso = useRef(new Animated.Value(0)).current;
  const [montado, setMontado] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMontado(true);
      Animated.timing(progreso, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progreso, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMontado(false);
      });
    }
  }, [visible, progreso]);

  // Botón "atrás" de Android cierra la hoja
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onCerrar();
      return true;
    });
    return () => sub.remove();
  }, [visible, onCerrar]);

  if (!montado) return null;

  const translateY = progreso.interpolate({
    inputRange: [0, 1],
    outputRange: [320, 0],
  });

  const ejecutar = (accion: () => void) => () => {
    onCerrar();
    accion();
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, { opacity: progreso }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            transform: [{ translateY }],
            paddingBottom: insets.bottom + 16,
            backgroundColor: theme.bgSurface,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.titulo, { color: theme.textPrimary }]}>
          Foto de perfil
        </Text>

        <Opcion
          icono="image-outline"
          label="Elegir de la galería"
          onPress={ejecutar(onElegirGaleria)}
        />
        <Opcion
          icono="camera-outline"
          label="Tomar una foto"
          onPress={ejecutar(onTomarFoto)}
        />
        {tieneAvatar && (
          <Opcion
            icono="trash-outline"
            label="Eliminar foto actual"
            color={theme.danger}
            onPress={ejecutar(onEliminar)}
          />
        )}

        <Pressable
          onPress={onCerrar}
          style={({ pressed }) => [
            styles.cancelar,
            {
              borderColor: theme.border,
              backgroundColor: pressed ? theme.borderLight : "transparent",
            },
          ]}
        >
          <Text style={[styles.cancelarTexto, { color: theme.textSecondary }]}>
            Cancelar
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function Opcion({
  icono,
  label,
  onPress,
  color,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  const { theme } = useTheme();
  const tint = color ?? theme.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.opcion,
        pressed && { backgroundColor: theme.borderLight },
      ]}
    >
      <Ionicons name={icono} size={22} color={tint} />
      <Text style={[styles.opcionTexto, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 12,
    gap: 4,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 10,
  },
  titulo: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
  },
  opcionTexto: { fontSize: 15, fontWeight: "500" },
  cancelar: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelarTexto: { fontSize: 14, fontWeight: "600" },
});
