// app/(tabs)/_layout.tsx
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { ActivityIndicator, ColorValue, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import RequiereAcceso from "@/features/auth/components/RequiereAcceso";

export const APP_HORIZONTAL_PADDING = 12;

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon =
  (name: IconName) =>
  ({ color, size }: { color?: ColorValue; size: number }) => (
    <Ionicons name={name} size={size} color={color as string} />
  );

function TabsContenido() {
  const { initialized } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  if (!initialized) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: theme.bgPrimary,
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary || theme.textMuted,
        sceneStyle: {
          backgroundColor: theme.bgPrimary,
          paddingLeft: APP_HORIZONTAL_PADDING,
          paddingRight: APP_HORIZONTAL_PADDING,
        },
        tabBarStyle: {
          backgroundColor: theme.bgSurface || theme.bgPrimary,
          borderTopColor: theme.border,
          height: 54 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: tabIcon("home-outline"),
        }}
      />
      <Tabs.Screen
        name="cotizar"
        options={{
          title: "Cotizar",
          tabBarIcon: tabIcon("calculator-outline"),
        }}
      />
      <Tabs.Screen
        name="pedidos"
        options={{
          title: "Pedidos",
          tabBarIcon: tabIcon("cube-outline"),
        }}
      />
      <Tabs.Screen
        name="inventario"
        options={{
          title: "Inventario",
          tabBarIcon: tabIcon("business-outline"),
        }}
      />
      <Tabs.Screen
        name="finanzas"
        options={{
          title: "Finanzas",
          tabBarIcon: tabIcon("stats-chart-outline"),
        }}
      />
    </Tabs>
  );
}

export default function TabsLayout() {
  return (
    <RequiereAcceso>
      <TabsContenido />
    </RequiereAcceso>
  );
}
