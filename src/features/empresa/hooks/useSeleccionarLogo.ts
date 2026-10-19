import * as ImagePicker from "expo-image-picker";
import { useCallback } from "react";
import { Alert } from "react-native";

/** Devuelve la URI local elegida o null si se canceló / sin permiso. */
export function useSeleccionarLogo() {
  return useCallback(async (): Promise<string | null> => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        "Permiso denegado",
        "Se requiere acceso a la galería para cambiar el logo de la empresa.",
      );
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    return !result.canceled && result.assets[0]?.uri
      ? result.assets[0].uri
      : null;
  }, []);
}
