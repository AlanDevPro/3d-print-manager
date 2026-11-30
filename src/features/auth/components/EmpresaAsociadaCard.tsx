import { useAcceso } from "@/context/AccesoContext";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const ETIQUETA_ROL: Record<string, string> = {
  propietario: "Propietario",
  empleado: "Empleado",
  cliente: "Cliente",
};

export default function EmpresaAsociadaCard() {
  const { acceso } = useAcceso();
  const membresia = acceso?.membresiaActiva;

  if (!membresia) return null;

  const raw = membresia as unknown as Record<string, unknown>;
  const nombreComercial =
    (typeof raw.nombreComercial === "string" && raw.nombreComercial) ||
    (typeof raw.nombre_comercial === "string" && raw.nombre_comercial) ||
    (typeof raw.empresaNombre === "string" && raw.empresaNombre) ||
    "Mi empresa";

  const logoUrl =
    (typeof raw.logoUrl === "string" && raw.logoUrl) ||
    (typeof raw.logo_url === "string" && raw.logo_url) ||
    null;

  const ciudad = typeof raw.ciudad === "string" ? raw.ciudad : null;
  const whatsapp = typeof raw.whatsapp === "string" ? raw.whatsapp : null;
  const rol = typeof raw.rol === "string" ? raw.rol : null;

  return (
    <View style={styles.card}>
      {logoUrl ? (
        <Image source={{ uri: logoUrl }} style={styles.logo} />
      ) : (
        <View style={[styles.logo, styles.logoFallback]}>
          <Ionicons name="business-outline" size={24} color="#0EA5E9" />
        </View>
      )}

      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>
          {nombreComercial}
        </Text>
        {ciudad ? (
          <Text style={styles.meta} numberOfLines={1}>
            {ciudad}
          </Text>
        ) : null}
        {whatsapp ? (
          <Text style={styles.meta} numberOfLines={1}>
            WhatsApp: {whatsapp}
          </Text>
        ) : null}
      </View>

      {rol ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{ETIQUETA_ROL[rol] ?? rol}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  logo: { width: 48, height: 48, borderRadius: 12 },
  logoFallback: {
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  meta: { fontSize: 12, color: "#64748B", fontWeight: "500", marginTop: 2 },
  badge: {
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 11, fontWeight: "700", color: "#0284C7" },
});
