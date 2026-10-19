import { useCallback, useState } from "react";
import { Alert } from "react-native";
import * as authService from "../services/authService";
import { validarCambioPassword } from "../utils/password";

export function useCambiarPassword() {
  const [visible, setVisible] = useState(false);
  const [passActual, setPassActual] = useState("");
  const [passNueva, setPassNueva] = useState("");
  const [enviando, setEnviando] = useState(false);

  const abrir = useCallback(() => setVisible(true), []);

  const cerrar = useCallback(() => {
    setVisible(false);
    setPassActual("");
    setPassNueva("");
  }, []);

  const enviar = useCallback(async () => {
    if (enviando) return;

    const mensaje = validarCambioPassword(passActual, passNueva);
    if (mensaje) {
      Alert.alert("Error", mensaje);
      return;
    }

    setEnviando(true);
    try {
      await authService.changePassword(passActual, passNueva);
      Alert.alert("Éxito", "Contraseña actualizada correctamente.");
      cerrar();
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.message ?? "No se pudo cambiar la contraseña.",
      );
    } finally {
      setEnviando(false);
    }
  }, [enviando, passActual, passNueva, cerrar]);

  return {
    visible,
    passActual,
    setPassActual,
    passNueva,
    setPassNueva,
    abrir,
    cerrar,
    enviar,
  };
}
