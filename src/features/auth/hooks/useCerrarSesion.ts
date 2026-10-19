import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import * as authService from "../services/authService";

export function useCerrarSesion() {
  const queryClient = useQueryClient();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleCerrarSesion = useCallback(() => {
    Alert.alert("Cerrar Sesión", "¿Estás seguro de que deseas salir?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar Sesión",
        style: "destructive",
        onPress: async () => {
          try {
            setIsSigningOut(true);
            await authService.signOut();
            queryClient.clear();
          } catch (error: any) {
            Alert.alert(
              "Error",
              error?.message ?? "No se pudo cerrar la sesión.",
            );
          } finally {
            setIsSigningOut(false);
          }
        },
      },
    ]);
  }, [queryClient]);

  return { isSigningOut, handleCerrarSesion };
}
