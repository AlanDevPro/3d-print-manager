import {
  CONTACTO_ADMIN,
  abrirCorreoAdmin,
  abrirLlamadaAdmin,
} from "@/features/auth/utils/contactoAdmin";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function ContactoAdminCard() {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Datos de contacto del administrador</Text>

      <TouchableOpacity
        style={styles.row}
        onPress={() => abrirCorreoAdmin().catch(() => {})}
      >
        <Ionicons name="mail-outline" size={18} color="#0284C7" />
        <Text style={styles.value}>{CONTACTO_ADMIN.email}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.row}
        onPress={() => abrirLlamadaAdmin().catch(() => {})}
      >
        <Ionicons name="call-outline" size={18} color="#0284C7" />
        <Text style={styles.value}>{CONTACTO_ADMIN.telefonoMostrar}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  title: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  value: { fontSize: 14, color: "#0284C7", fontWeight: "600", flexShrink: 1 },
});