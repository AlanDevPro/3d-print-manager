//app/(admin)/_layout.tsx
import { useAdminColors } from "@/features/admin/constants";
import { useEsAdmin } from "@/features/admin/hooks/useEsAdmin";
import { obtenerMetricas } from "@/features/admin/services/dashboardAdminService";
import { useAsyncData } from "@/hooks/useAsyncData";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, ColorValue, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = keyof typeof Ionicons.glyphMap;

const icon =
  (activo: IconName, inactivo: IconName) =>
  ({
    color,
    focused,
    size,
  }: {
    color?: ColorValue;
    focused: boolean;
    size: number;
  }) => (
    <Ionicons
      name={focused ? activo : inactivo}
      size={size}
      color={color as string}
    />
  );

export default function AdminLayout() {
  const c = useAdminColors();
  const insets = useSafeAreaInsets();
  const esAdmin = useEsAdmin();
  const puedeCargarMetricas = esAdmin === true;

  const { data: metricas, reloadSilent } = useAsyncData(obtenerMetricas, [], {
    enabled: puedeCargarMetricas,
    label: "admin-layout-metricas",
  });

  // Refresca los contadores (badges) cada minuto solo cuando el acceso admin está confirmado
  useEffect(() => {
    if (!puedeCargarMetricas) return;
    const t = setInterval(() => void reloadSilent(), 60_000);
    return () => clearInterval(t);
  }, [puedeCargarMetricas, reloadSilent]);

  if (esAdmin === null) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c.bg,
        }}
      >
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  if (!esAdmin) {
    return <Redirect href="/" />;
  }

  const badge = (n?: number) => (n && n > 0 ? n : undefined);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.border,
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom:
            Platform.OS === "ios" ? insets.bottom : Math.max(insets.bottom, 8),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Panel", tabBarIcon: icon("grid", "grid-outline") }}
      />
      <Tabs.Screen
        name="solicitudes"
        options={{
          title: "Solicitudes",
          tabBarIcon: icon("person-add", "person-add-outline"),
          tabBarBadge: badge(metricas?.solicitudesPendientes),
        }}
      />
      <Tabs.Screen
        name="empresas"
        options={{
          title: "Empresas",
          tabBarIcon: icon("business", "business-outline"),
        }}
      />
      <Tabs.Screen
        name="cobros"
        options={{
          title: "Cobros",
          tabBarIcon: icon("wallet", "wallet-outline"),
          tabBarBadge: badge(metricas?.pagosPendientes),
        }}
      />
      <Tabs.Screen
        name="mas"
        options={{
          title: "Más",
          tabBarIcon: icon(
            "ellipsis-horizontal-circle",
            "ellipsis-horizontal-circle-outline",
          ),
        }}
      />
      {/* Pantallas ocultas del tab bar (se navega a ellas desde Panel / Más / Empresas) */}
      <Tabs.Screen name="empresa/[id]" options={{ href: null }} />
      <Tabs.Screen name="propietarios" options={{ href: null }} />
      <Tabs.Screen name="planes" options={{ href: null }} />
      <Tabs.Screen name="auditoria" options={{ href: null }} />
    </Tabs>
  );
}
