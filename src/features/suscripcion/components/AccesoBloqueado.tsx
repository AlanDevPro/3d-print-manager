// src/features/suscripcion/components/AccesoBloqueado.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AdminButton } from "@/features/admin/components/AdminButton";
import { useAdminColors } from "@/features/admin/constants";
import { supabase } from "../../../../supabase/client";
import { CONTACTO_ADMIN } from "../constants";
import type { AccesoEmpresa } from "../types";

interface Props { acceso: AccesoEmpresa; refrescando?: boolean; onReintentar: () => void }

const TEXTOS: Record<string, { titulo: string; detalle: string; icon: keyof typeof Ionicons.glyphMap }> = {
  vencida: { titulo: "Tu plan venció", detalle: "El acceso a la empresa está pausado hasta renovar la suscripción. Tus datos están a salvo.", icon: "time-outline" },
  suspendida: { titulo: "Empresa suspendida", detalle: "El administrador suspendió temporalmente el acceso a esta empresa.", icon: "pause-circle-outline" },
  cancelada: { titulo: "Suscripción cancelada", detalle: "Esta empresa ya no tiene una suscripción vigente.", icon: "close-circle-outline" },
  cuenta_bloqueada: { titulo: "Cuenta bloqueada", detalle: "Tu cuenta fue bloqueada por el administrador.", icon: "lock-closed-outline" },
  sin_suscripcion: { titulo: "Sin suscripción activa", detalle: "Esta empresa aún no tiene un plan asignado.", icon: "help-circle-outline" },
};

export function AccesoBloqueado({ acceso, refrescando, onReintentar }: Props) {
  const c = useAdminColors();
  const t = TEXTOS[acceso.estado] ?? TEXTOS.sin_suscripcion;
  const wa = `https://wa.me/591${CONTACTO_ADMIN.whatsapp}?text=${encodeURIComponent("Hola, quiero renovar / consultar mi suscripción.")}`;

  return (
    <SafeAreaView style={[s.root, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={[s.icon, { backgroundColor: `${c.danger}22` }]}><Ionicons name={t.icon} size={44} color={c.danger} /></View>
        <Text style={[s.title, { color: c.text }]}>{t.titulo}</Text>
        <Text style={[s.text, { color: c.muted }]}>{t.detalle}</Text>
        {!!acceso.motivo && <Text style={[s.text, { color: c.warning }]}>Motivo: {acceso.motivo}</Text>}
        <Text style={[s.text, { color: c.muted }]}>
          Si eres empleado, comunícate con el propietario de la empresa. Si eres propietario, contacta al administrador para renovar.
        </Text>

        <View style={{ gap: 10, alignSelf: "stretch", marginTop: 12 }}>
          <AdminButton label="Contactar por WhatsApp" icon="logo-whatsapp" tone="success" onPress={() => Linking.openURL(wa)} />
          <AdminButton label="Enviar correo" icon="mail-outline" variant="soft" onPress={() => Linking.openURL(`mailto:${CONTACTO_ADMIN.email}`)} />
          <AdminButton label={refrescando ? "Verificando…" : "Ya renové, verificar"} icon="refresh-outline" variant="soft" tone="info" onPress={onReintentar} disabled={refrescando} />
          <AdminButton label="Cerrar sesión" tone="muted" variant="soft" onPress={() => void supabase.auth.signOut()} />
        </View>
        {refrescando && <ActivityIndicator color={c.primary} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 12 },
  icon: { width: 88, height: 88, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", textAlign: "center" },
  text: { fontSize: 14, lineHeight: 21, textAlign: "center" },
});
