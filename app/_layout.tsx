// app/_layout.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "../src/context/AuthContext";
import { ConfiguracionTallerProvider } from "../src/context/ConfiguracionTallerContext";
import { EmpresaProvider, useEmpresa } from "../src/context/EmpresaContext";
import { ThemeProvider } from "../src/context/ThemeContext";
import { useAuth } from "../src/features/auth/hooks/useAuth";
import { useTheme } from "../src/hooks/useTheme";

// Importa las funciones del servicio de notificaciones
import {
  configurarCanalAndroid,
  registrarPushToken,
  usePushNotificationsSetup,
} from "../src/services/notifications/pushNotificationsService";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5,
    },
  },
});

function ConfiguredTallerProvider({ children }: { children: React.ReactNode }) {
  const { empresa } = useEmpresa();
  const empresaId = empresa?.id ?? null;

  return (
    <ConfiguracionTallerProvider empresaId={empresaId}>
      {children}
    </ConfiguracionTallerProvider>
  );
}

/**
 * COMPONENTE AUXILIAR DE NOTIFICACIONES
 * Se ejecuta solo cuando el usuario está autenticado y su empresa está lista.
 * Se encarga de inicializar el canal de Android, registrar el token Push y escuchar clics.
 */
function NotificationManager({ userId }: { userId: string }) {
  const { empresa } = useEmpresa();
  const router = useRouter();

  // 1. CONFIGURAR CANAL DE ANDROID AL INICIAR
  useEffect(() => {
    configurarCanalAndroid();
  }, []);

  // 2. ESCUCHAR CLICS EN NOTIFICACIONES
  usePushNotificationsSetup((data: any) => {
    // Cuando el usuario hace clic en la notificación, la app lo redirige al detalle del pedido.
    if (data?.pedido_id) {
      router.push(`/pedidos/${data.pedido_id}` as any);
    }
  });

  // 3. REGISTRAR O ACTUALIZAR EL PUSH TOKEN AUTOMÁTICAMENTE
  useEffect(() => {
    if (userId && empresa?.id) {
      registrarPushToken(userId, empresa.id);
    }
  }, [userId, empresa?.id]);

  return null; // Componente puramente lógico, no renderiza UI
}

function RootNavigation() {
  const { session, user, initialized } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (session && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    }
  }, [session, initialized, segments, router]);

  if (!initialized) {
    return (
      <View
        style={[styles.loaderContainer, { backgroundColor: theme.bgPrimary }]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const userId = session?.user?.id ?? user?.id ?? null;

  return (
    <EmpresaProvider userId={userId}>
      <ConfiguredTallerProvider>
        {/* Si hay un usuario con sesión, activamos el gestor de notificaciones */}
        {userId && <NotificationManager userId={userId} />}

        {/* 🚀 Stack de Navegación Raíz Profesional */}
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          {/* Pestañas principales y autenticación */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />

          {/* 📱 Registro explícito de la pantalla de detalle de pedido */}
          <Stack.Screen
            name="pedidos/[id]"
            options={{
              headerShown: false, // Usamos nuestro propio header con back button
              presentation: "card",
              animation: "slide_from_right", // Transición nativa profesional
            }}
          />
        </Stack>
      </ConfiguredTallerProvider>
    </EmpresaProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={styles.rootContainer}>
        <ThemeProvider>
          <AuthProvider>
            <RootNavigation />
          </AuthProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
