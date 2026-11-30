import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  abrirSolicitudPorEmail,
  abrirSolicitudPorWhatsApp,
  DatosSolicitante,
} from "@/features/auth/utils/contactoAdmin";
import {
  crearSolicitudPropietario,
  obtenerMiUltimaSolicitud,
} from "@/features/auth/services/solicitudesService";
import type {
  CanalSolicitud,
  SolicitudPropietario,
} from "@/features/auth/types/solicitud.types";

interface Props {
  solicitante: { nombre?: string | null; email?: string | null };
  onSolicitudCreada?: (s: SolicitudPropietario) => void;
}

const codigoCorto = (id: string) => id.slice(0, 8).toUpperCase();

const formatearFecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function SolicitudBotones({ solicitante, onSolicitudCreada }: Props) {
  const [cargando, setCargando] = useState<CanalSolicitud | null>(null);
  const [solicitud, setSolicitud] = useState<SolicitudPropietario | null>(null);
  const [inicial, setInicial] = useState(true);

  useEffect(() => {
    obtenerMiUltimaSolicitud()
      .then(setSolicitud)
      .catch(() => {})
      .finally(() => setInicial(false));
  }, []);

  const solicitar = useCallback(
    async (canal: CanalSolicitud) => {
      if (cargando) return;
      setCargando(canal);

      let creada: SolicitudPropietario;
      try {
        creada = await crearSolicitudPropietario({
          canal,
          mensaje: `Solicitud de alta como propietario vía ${
            canal === "whatsapp" ? "WhatsApp" : "correo electrónico"
          }`,
        });
        setSolicitud(creada);
        onSolicitudCreada?.(creada);
      } catch (e: any) {
        setCargando(null);
        Alert.alert(
          "No se pudo registrar la solicitud",
          e?.message ?? "Inténtalo nuevamente en unos minutos.",
        );
        return;
      }

      // Preparar datos para las funciones del utilitario
      const datosContacto: DatosSolicitante = {
        nombre: `${solicitante.nombre || creada.nombreSolicitante || ""} (Ref: #${codigoCorto(creada.id)})`,
        email: solicitante.email || creada.emailSolicitante,
      };

      try {
        if (canal === "whatsapp") {
          await abrirSolicitudPorWhatsApp(datosContacto);
        } else {
          await abrirSolicitudPorEmail(datosContacto);
        }
      } catch {
        Alert.alert(
          "Solicitud registrada",
          `Tu solicitud #${codigoCorto(creada.id)} fue registrada, pero no pudimos abrir ${
            canal === "whatsapp" ? "WhatsApp" : "tu aplicación de correo"
          }. El administrador la revisará directamente en el sistema.`,
        );
      } finally {
        setCargando(null);
      }
    },
    [cargando, solicitante.email, solicitante.nombre, onSolicitudCreada],
  );

  if (inicial) {
    return <ActivityIndicator size="small" color="#0284C7" />;
  }

  const pendiente = solicitud?.estado === "pendiente";
  const rechazada = solicitud?.estado === "rechazada";

  return (
    <View style={styles.container}>
      {pendiente && solicitud ? (
        <View style={[styles.banner, styles.bannerPendiente]}>
          <Ionicons name="time-outline" size={18} color="#B45309" />
          <Text style={styles.bannerTextPendiente}>
            Solicitud #{codigoCorto(solicitud.id)} en revisión (enviada el{" "}
            {formatearFecha(solicitud.createdAt)}). Cuando sea aprobada, presiona
            "Verificar nuevamente".
          </Text>
        </View>
      ) : null}

      {rechazada && solicitud ? (
        <View style={[styles.banner, styles.bannerRechazada]}>
          <Ionicons name="close-circle-outline" size={18} color="#B91C1C" />
          <Text style={styles.bannerTextRechazada}>
            Tu última solicitud fue rechazada
            {solicitud.motivoRechazo ? `: ${solicitud.motivoRechazo}` : "."} Puedes
            enviar una nueva.
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.btn, styles.btnWhatsapp, !!cargando && styles.btnDisabled]}
        onPress={() => solicitar("whatsapp")}
        disabled={!!cargando}
        activeOpacity={0.85}
      >
        {cargando === "whatsapp" ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
            <Text style={styles.btnText}>
              {pendiente ? "Reenviar por WhatsApp" : "Solicitar por WhatsApp"}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btn, styles.btnCorreo, !!cargando && styles.btnDisabled]}
        onPress={() => solicitar("correo")}
        disabled={!!cargando}
        activeOpacity={0.85}
      >
        {cargando === "correo" ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="mail-outline" size={20} color="#FFFFFF" />
            <Text style={styles.btnText}>
              {pendiente ? "Reenviar por correo" : "Solicitar por correo"}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    minHeight: 48,
  },
  btnWhatsapp: { backgroundColor: "#16A34A" },
  btnCorreo: { backgroundColor: "#0284C7" },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerPendiente: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
  bannerRechazada: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
  bannerTextPendiente: { flex: 1, color: "#92400E", fontSize: 12, lineHeight: 17, fontWeight: "600" },
  bannerTextRechazada: { flex: 1, color: "#991B1B", fontSize: 12, lineHeight: 17, fontWeight: "600" },
});