// src/features/auth/components/SinEmpresaScreen.tsx
import { useAcceso } from "@/context/AccesoContext";
import ContactoAdminCard from "@/features/auth/components/ContactoAdminCard";
import SolicitudBotones from "@/features/auth/components/SolicitudBotones";
import { signOut } from "@/features/auth/services/authService";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type MotivoSinEmpresa = "sin_membresia" | "sin_empresa" | "membresia_inactiva";

const TEXTOS: Record<
  MotivoSinEmpresa,
  { titulo: string; descripcion: string }
> = {
  sin_membresia: {
    titulo: "Aún no perteneces a ninguna empresa",
    descripcion:
      "Tu cuenta fue creada correctamente, pero todavía no está vinculada a una empresa dentro de Cotizador 3D.",
  },
  sin_empresa: {
    titulo: "Tu cuenta no está asociada a una empresa",
    descripcion:
      "Para usar la aplicación necesitas pertenecer a una empresa registrada como propietario o empleado.",
  },
  membresia_inactiva: {
    titulo: "Tu acceso se encuentra inactivo",
    descripcion:
      "Tu vinculación con la empresa está inactiva o pendiente de aprobación. Contacta al administrador para reactivarla.",
  },
};

export default function SinEmpresaScreen() {
  const insets = useSafeAreaInsets();
  const { acceso, usuario, refrescar, verificando } = useAcceso();
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const router = useRouter();

  const rawAcceso = acceso as unknown as Record<string, unknown> | null;
  const estadoMembresia =
    acceso?.membresiaActiva &&
    typeof (acceso.membresiaActiva as unknown as Record<string, unknown>)
      .estado === "string"
      ? String(
          (acceso.membresiaActiva as unknown as Record<string, unknown>).estado,
        )
      : null;

  const motivo: MotivoSinEmpresa =
    estadoMembresia && estadoMembresia !== "activo"
      ? "membresia_inactiva"
      : typeof rawAcceso?.motivo === "string" &&
          (rawAcceso.motivo === "sin_membresia" ||
            rawAcceso.motivo === "sin_empresa" ||
            rawAcceso.motivo === "membresia_inactiva")
        ? rawAcceso.motivo
        : "sin_empresa";

  const { titulo, descripcion } = TEXTOS[motivo];

  const handleSignOut = async () => {
    if (cerrandoSesion) return;

    try {
      setCerrandoSesion(true);
      await signOut();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      setCerrandoSesion(false);
      router.replace("/login" as any);
    }
  };

  return (
    <LinearGradient
      colors={["#0B132B", "#1C2541", "#0B132B"]}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="business-outline" size={34} color="#0EA5E9" />
          </View>

          <Text style={styles.title}>{titulo}</Text>
          <Text style={styles.description}>{descripcion}</Text>

          {usuario?.email ? (
            <View style={styles.accountPill}>
              <Ionicons
                name="person-circle-outline"
                size={16}
                color="#475569"
              />
              <Text style={styles.accountText} numberOfLines={1}>
                {usuario.email}
              </Text>
            </View>
          ) : null}

          <View style={styles.infoBlock}>
            <View style={styles.infoHeader}>
              <Ionicons name="briefcase-outline" size={18} color="#0284C7" />
              <Text style={styles.infoTitle}>¿Quieres ser propietario?</Text>
            </View>
            <Text style={styles.infoText}>
              Si deseas administrar tu propia empresa dentro de la plataforma,
              contacta con la administración o envía una solicitud directamente
              desde aquí.
            </Text>
          </View>

          <View style={styles.infoBlock}>
            <View style={styles.infoHeader}>
              <Ionicons name="people-outline" size={18} color="#0284C7" />
              <Text style={styles.infoTitle}>¿Eres empleado?</Text>
            </View>
            <Text style={styles.infoText}>
              Espera a que el propietario de tu empresa te proporcione tus
              credenciales de acceso y te vincule a ella. Una vez vinculado,
              presiona "Verificar nuevamente".
            </Text>
          </View>

          <SolicitudBotones
            solicitante={{ nombre: usuario?.nombre, email: usuario?.email }}
          />

          <ContactoAdminCard />

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={refrescar}
            disabled={verificando || cerrandoSesion}
            activeOpacity={0.85}
          >
            {verificando ? (
              <ActivityIndicator size="small" color="#0284C7" />
            ) : (
              <>
                <Ionicons name="refresh-outline" size={18} color="#0284C7" />
                <Text style={styles.refreshText}>Verificar nuevamente</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleSignOut}
            disabled={cerrandoSesion}
          >
            {cerrandoSesion ? (
              <ActivityIndicator size="small" color="#64748B" />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={18} color="#64748B" />
                <Text style={styles.logoutText}>Cerrar sesión</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20 },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 24,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    fontWeight: "500",
    lineHeight: 20,
  },
  accountPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: "center",
    maxWidth: "100%",
  },
  accountText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
    flexShrink: 1,
  },
  infoBlock: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderLeftWidth: 3,
    borderLeftColor: "#0EA5E9",
  },
  infoHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  infoText: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 19,
    fontWeight: "500",
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#BAE6FD",
    backgroundColor: "#F0F9FF",
    minHeight: 46,
  },
  refreshText: { color: "#0284C7", fontWeight: "700", fontSize: 14 },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 6,
  },
  logoutText: { color: "#64748B", fontWeight: "600", fontSize: 14 },
});
