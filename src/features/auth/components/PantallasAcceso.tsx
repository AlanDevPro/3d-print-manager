import { signOut } from "@/features/auth/services/authService";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export function PantallaVerificando({
  mensaje = "Verificando tu acceso y empresa...",
}: {
  mensaje?: string;
}) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#0EA5E9" />
      <Text style={styles.text}>{mensaje}</Text>
    </View>
  );
}

export function PantallaErrorAcceso({
  error,
  onReintentar,
}: {
  error: string | null;
  onReintentar: () => void;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>No pudimos verificar tu acceso</Text>
      <Text style={styles.text}>
        {error ?? "Revisa tu conexión a internet e inténtalo nuevamente."}
      </Text>
      <TouchableOpacity
        style={styles.primary}
        onPress={onReintentar}
        activeOpacity={0.85}
      >
        <Text style={styles.primaryText}>Reintentar</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => signOut().catch(() => {})}
        activeOpacity={0.7}
      >
        <Text style={styles.link}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B132B",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 14,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  text: {
    color: "#CBD5E1",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "500",
  },
  primary: {
    backgroundColor: "#0EA5E9",
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  primaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  link: { color: "#38BDF8", fontWeight: "600", fontSize: 14, marginTop: 4 },
});