import { useUpdatePerfil } from "@/features/auth/hooks/usePerfilHibrido";
import { seleccionarImagen, type OrigenImagen } from "@/services/imagePicker";
import { useCallback, useEffect, useState } from "react";
import { Alert, Linking } from "react-native";
import { eliminarAvatarStorage, subirAvatar } from "../services/avatarService";
import type { AccountInfo } from "../types";

/**
 * Gestiona la foto de perfil de forma independiente:
 * cada cambio se sube y se persiste al instante, sin depender de "Editar" en Datos Personales.
 */
export function useAvatarPerfil(cuenta: AccountInfo) {
  const { mutateAsync } = useUpdatePerfil();

  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  // Cuando llega la URL definitiva desde el servidor, se descarta la vista previa local
  useEffect(() => {
    setPreviewUri(null);
  }, [cuenta.avatarUrl]);

  const manejarError = useCallback((error: any) => {
    if (error?.name === "PermisoDenegadoError") {
      Alert.alert("Permiso requerido", error.message, [
        { text: "Cancelar", style: "cancel" },
        { text: "Abrir ajustes", onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    Alert.alert(
      "No se pudo actualizar la foto",
      error?.message ?? "Intenta nuevamente.",
    );
  }, []);

  const guardarAvatar = useCallback(
    async (uri: string) => {
      setPreviewUri(uri);
      setProcesando(true);
      try {
        const url = await subirAvatar(cuenta.id, uri);
        await mutateAsync({ userId: cuenta.id, updates: { avatarUrl: url } });
      } catch (error) {
        setPreviewUri(null);
        manejarError(error);
      } finally {
        setProcesando(false);
      }
    },
    [cuenta.id, mutateAsync, manejarError],
  );

  const cambiarFoto = useCallback(
    async (origen: OrigenImagen) => {
      if (!cuenta.id || procesando) return;
      let uri: string | null = null;
      try {
        uri = await seleccionarImagen(origen);
      } catch (error) {
        manejarError(error);
        return;
      }
      if (uri) await guardarAvatar(uri);
    },
    [cuenta.id, procesando, guardarAvatar, manejarError],
  );

  const eliminarFoto = useCallback(() => {
    if (!cuenta.id || procesando) return;
    Alert.alert("Eliminar foto", "¿Quieres quitar tu foto de perfil?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          setProcesando(true);
          try {
            await eliminarAvatarStorage(cuenta.id);
            await mutateAsync({
              userId: cuenta.id,
              updates: { avatarUrl: "" },
            });
          } catch (error) {
            manejarError(error);
          } finally {
            setProcesando(false);
          }
        },
      },
    ]);
  }, [cuenta.id, procesando, mutateAsync, manejarError]);

  const avatarUri = previewUri ?? cuenta.avatarUrl;

  return {
    avatarUri,
    tieneAvatar: !!avatarUri,
    procesando,
    sheetVisible,
    abrirSheet: () => setSheetVisible(true),
    cerrarSheet: () => setSheetVisible(false),
    elegirGaleria: () => cambiarFoto("galeria"),
    tomarFoto: () => cambiarFoto("camara"),
    eliminarFoto,
  };
}
