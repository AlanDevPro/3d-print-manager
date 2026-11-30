// app/_layout.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AccesoProvider } from "@/context/AccesoContext";
import AccesoGate from "@/features/auth/components/AccesoGate";
import { AuthProvider } from "../src/context/AuthContext";
import { ConfiguracionTallerProvider } from "../src/context/ConfiguracionTallerContext";
import { EmpresaProvider, useEmpresa } from "../src/context/EmpresaContext";
import { ThemeProvider } from "../src/context/ThemeContext";
import { useAuth } from "../src/features/auth/hooks/useAuth";
import { useTheme } from "../src/hooks/useTheme";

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

function NotificationManager({ userId }: { userId: string }) {
  const { empresa } = useEmpresa();
  const router = useRouter();

  useEffect(() => {
    configurarCanalAndroid();
  }, []);

  usePushNotificationsSetup((data: any) => {
    if (data?.pedido_id) {
      router.push(`/pedidos/${data.pedido_id}` as any);
    }
  });

  useEffect(() => {
    if (userId && empresa?.id) {
      registrarPushToken(userId, empresa.id);
    }
  }, [userId, empresa?.id]);

  return null;
}

function RootNavigation() {
  const { session, user, initialized } = useAuth();
  const { theme } = useTheme();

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
        <AccesoProvider>
          {userId && <NotificationManager userId={userId} />}

          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.bgPrimary },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen
              name="pedidos/[id]"
              options={{
                headerShown: false,
                presentation: "card",
                animation: "slide_from_right",
              }}
            />
          </Stack>

          <AccesoGate />
        </AccesoProvider>
      </ConfiguredTallerProvider>
    </EmpresaProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={styles.rootContainer}>
          <ThemeProvider>
            <AuthProvider>
              <StatusBar style="auto" />
              <RootNavigation />
            </AuthProvider>
          </ThemeProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </SafeAreaProvider>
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
