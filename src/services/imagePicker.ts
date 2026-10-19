import * as ImagePicker from "expo-image-picker";

export type OrigenImagen = "galeria" | "camara";

export class PermisoDenegadoError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "PermisoDenegadoError";
  }
}

interface Opciones {
  aspect?: [number, number];
  quality?: number;
}

/** Devuelve la URI local de la imagen elegida, o null si el usuario canceló. */
export async function seleccionarImagen(
  origen: OrigenImagen,
  { aspect = [1, 1], quality = 0.8 }: Opciones = {},
): Promise<string | null> {
  if (origen === "camara") {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      throw new PermisoDenegadoError(
        "Necesitamos acceso a la cámara para tomar tu foto de perfil.",
      );
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect,
      quality,
    });
    return !result.canceled && result.assets[0]?.uri
      ? result.assets[0].uri
      : null;
  }

  // El selector de galería del sistema no requiere permisos
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect,
    quality,
  });
  return !result.canceled && result.assets[0]?.uri
    ? result.assets[0].uri
    : null;
}
