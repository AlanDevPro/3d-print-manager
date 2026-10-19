import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "../../../../supabase/client";

const BUCKET = "empresa-assets";
type Extension = "jpeg" | "png";

const rutaAvatar = (userId: string, ext: Extension) =>
  `avatars/user_${userId}.${ext}`;

function esUriLocal(uri: string): boolean {
  return (
    uri.startsWith("file://") ||
    uri.startsWith("ph://") ||
    uri.startsWith("content://")
  );
}

/**
 * Sube o reemplaza la foto de perfil (un único archivo por usuario, upsert).
 * Devuelve la URL pública con parámetro anti-caché.
 */
export async function subirAvatar(
  userId: string,
  uriLocal: string,
): Promise<string> {
  if (!esUriLocal(uriLocal)) return uriLocal;

  const base64Data = await FileSystem.readAsStringAsync(uriLocal, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const extensionRaw = uriLocal.split("?")[0].split(".").pop()?.toLowerCase();
  const ext: Extension = extensionRaw === "png" ? "png" : "jpeg";
  const otra: Extension = ext === "png" ? "jpeg" : "png";
  const filePath = rutaAvatar(userId, ext);

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, decode(base64Data), {
      contentType: `image/${ext}`,
      cacheControl: "3600",
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`No se pudo subir la foto: ${uploadError.message}`);
  }

  // Evita dejar huérfana una foto anterior con otra extensión (mejor esfuerzo)
  await supabase.storage.from(BUCKET).remove([rutaAvatar(userId, otra)]);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
  return `${data.publicUrl}?t=${Date.now()}`;
}

/** Elimina la foto del Storage (mejor esfuerzo, ignora si no existe). */
export async function eliminarAvatarStorage(userId: string): Promise<void> {
  await supabase.storage
    .from(BUCKET)
    .remove([rutaAvatar(userId, "jpeg"), rutaAvatar(userId, "png")]);
}
