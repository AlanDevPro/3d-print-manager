// app/(admin)/mas.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AdminScreen } from "@/features/admin/components";
import { useAdminColors } from "@/features/admin/constants";
import { supabase } from "../../supabase/client";

interface Item { icon: keyof typeof Ionicons.glyphMap; titulo: string; detalle: string; ruta: string }

const ITEMS: Item[] = [
  { icon: "people-outline", titulo: "Propietarios", detalle: "Cuentas, bloqueo y contacto", ruta: "/(admin)/propietarios" },
  { icon: "pricetags-outline", titulo: "Planes y precios", detalle: "Prueba, semanal y mensual", ruta: "/(admin)/planes" },
  { icon: "document-text-outline", titulo: "Auditoría", detalle: "Historial de acciones del admin", ruta: "/(admin)/auditoria" },
];

export default function MasAdminScreen() {
  const c = useAdminColors();
  const router = useRouter();

  const cerrarSesion = () =>
    Alert.alert("Cerrar sesión", "¿Salir del panel de administración?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: () => void supabase.auth.signOut() },
    ]);

  return (
    <AdminScreen title="Más" subtitle="Gestión avanzada de la plataforma">
      <ScrollView contentContainerStyle={s.content}>
        {ITEMS.map((i) => (
          <Pressable key={i.ruta} onPress={() => router.push(i.ruta as Href)}
            style={({ pressed }) => [s.item, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}>
            <View style={[s.icon, { backgroundColor: `${c.primary}22` }]}><Ionicons name={i.icon} size={20} color={c.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[s.t, { color: c.text }]}>{i.titulo}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }}>{i.detalle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </Pressable>
        ))}
        <Pressable onPress={cerrarSesion} style={[s.item, { backgroundColor: c.card, borderColor: c.border, marginTop: 12 }]}>
          <View style={[s.icon, { backgroundColor: `${c.danger}22` }]}><Ionicons name="log-out-outline" size={20} color={c.danger} /></View>
          <Text style={[s.t, { color: c.danger, flex: 1 }]}>Cerrar sesión</Text>
        </Pressable>
      </ScrollView>
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderRadius: 18, padding: 14 },
  icon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  t: { fontSize: 15, fontWeight: "800" },
});
