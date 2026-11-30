import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { supabase } from "../../supabase/client"; // Asegúrate de que esta ruta apunte a tu cliente de Supabase

export default function AuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Obtenemos la sesión actual tras el retorno de Google OAuth
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error("Error al obtener la sesión de Supabase:", error.message);
          router.replace("/(auth)/login");
          return;
        }

        if (session) {
          // Si la sesión existe y el usuario es propietario/está asociado,
          // lo redirigimos a tu diseño de pestañas (tu página de inicio)
          router.replace("/(tabs)");
        } else {
          router.replace("/(auth)/login");
        }
      } catch (err) {
        console.error("Error inesperado en callback de auth:", err);
        router.replace("/(auth)/login");
      }
    };

    handleAuthCallback();
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#00F2FE" />
      <Text style={styles.text}>Completando inicio de sesión...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B132B",
  },
  text: {
    color: "#FFFFFF",
    marginTop: 14,
    fontSize: 16,
    fontWeight: "600",
  },
});