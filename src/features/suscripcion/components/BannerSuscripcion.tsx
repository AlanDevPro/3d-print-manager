// src/features/suscripcion/components/BannerSuscripcion.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useAdminColors } from "@/features/admin/constants";
import { textoVencimiento } from "@/features/admin/utils/format";
import { DIAS_AVISO_VENCIMIENTO } from "../constants";
import type { AccesoEmpresa } from "../types";

/** Aviso discreto: prueba gratuita en curso o vencimiento cercano. No se muestra si no aplica. */
export function BannerSuscripcion({ acceso }: { acceso: AccesoEmpresa }) {
  const c = useAdminColors();
  const dias = acceso.diasRestantes;
  const porVencer = dias !== null && dias <= DIAS_AVISO_VENCIMIENTO;
  if (!acceso.esPrueba && !porVencer) return null;

  const color = porVencer ? c.warning : c.info;
  const texto = acceso.esPrueba
    ? `Prueba gratuita · ${textoVencimiento(dias)}`
    : `Tu plan ${acceso.plan ?? ""} · ${textoVencimiento(dias)}`;

  return (
    <View style={[s.box, { backgroundColor: `${color}22`, borderColor: color }]}>
      <Ionicons name={porVencer ? "alarm-outline" : "flask-outline"} size={16} color={color} />
      <Text style={[s.text, { color }]} numberOfLines={1}>{texto}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1 },
  text: { fontSize: 12, fontWeight: "700", flex: 1 },
});
