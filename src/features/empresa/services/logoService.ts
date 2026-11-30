//src/features/empresa/services/logoService.ts
import { decode } from "base64-arraybuffer";
import { supabase } from "../../../../supabase/client";
// API legacy para compatibilidad con Expo SDK 54+
import * as FileSystem from "expo-file-system/legacy";

const BUCKET = "empresa-assets";

export function esUriLocal(uri: string): boolean {
  return (
    uri.startsWith("file://") ||
    uri.startsWith("ph://") ||
    uri.startsWith("content://")
  );
}

/**
 * Sube o reemplaza el logo en 'empresa-assets' usando una ruta fija por empresa (upsert).
 * Si la URI ya es remota, la devuelve intacta.
 */
export async function subirLogoEmpresa(
  uriLocal: string,
  empresaId: string,
): Promise<string> {
  if (!esUriLocal(uriLocal)) return uriLocal;

  const base64Data = await FileSystem.readAsStringAsync(uriLocal, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const extensionRaw = uriLocal.split(".").pop()?.toLowerCase() ?? "jpeg";
  const fileExt = extensionRaw === "png" ? "png" : "jpeg";
  const filePath = `logos/logo_${empresaId || "singleton"}.${fileExt}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, decode(base64Data), {
      contentType: `image/${fileExt}`,
      cacheControl: "0",
      upsert: true,
    });

  if (error) {
    throw new Error(
      `Error al subir o reemplazar el logo en Storage: ${error.message}`,
    );
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
  // cache busting para forzar recarga en la UI
  return `${data.publicUrl}?t=${Date.now()}`;
}
