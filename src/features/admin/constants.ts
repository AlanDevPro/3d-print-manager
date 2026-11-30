// src/features/admin/constants.ts
import { useColorScheme } from "react-native";
import type { EstadoPago, EstadoSolicitud, EstadoSuscripcion } from "./types";

const light = {
  bg: "#F4F6FA", card: "#FFFFFF", text: "#0F172A", muted: "#64748B", border: "#E2E8F0",
  primary: "#4F46E5", success: "#16A34A", warning: "#D97706", danger: "#DC2626", info: "#0284C7",
  onPrimary: "#FFFFFF", overlay: "rgba(15,23,42,0.5)",
};
const dark: typeof light = {
  bg: "#0B1220", card: "#131C2E", text: "#F1F5F9", muted: "#94A3B8", border: "#1F2A3F",
  primary: "#818CF8", success: "#4ADE80", warning: "#FBBF24", danger: "#F87171", info: "#38BDF8",
  onPrimary: "#0B1220", overlay: "rgba(0,0,0,0.65)",
};

export type AdminColors = typeof light;
export type Tone = "primary" | "success" | "warning" | "danger" | "info" | "muted";

/** Paleta propia del panel admin (claro/oscuro según el sistema). Cámbiala por tu useTheme si lo prefieres. */
export function useAdminColors(): AdminColors {
  return useColorScheme() === "dark" ? dark : light;
}

export const SUSCRIPCION_META: Record<EstadoSuscripcion, { label: string; tone: Tone; icon: string }> = {
  prueba: { label: "En prueba", tone: "info", icon: "flask-outline" },
  activa: { label: "Activa", tone: "success", icon: "checkmark-circle-outline" },
  vencida: { label: "Vencida", tone: "danger", icon: "time-outline" },
  suspendida: { label: "Suspendida", tone: "warning", icon: "pause-circle-outline" },
  cancelada: { label: "Cancelada", tone: "muted", icon: "close-circle-outline" },
  sin_suscripcion: { label: "Sin plan", tone: "muted", icon: "help-circle-outline" },
};
export const SOLICITUD_META: Record<EstadoSolicitud, { label: string; tone: Tone }> = {
  pendiente: { label: "Pendiente", tone: "warning" },
  aprobada: { label: "Aprobada", tone: "success" },
  rechazada: { label: "Rechazada", tone: "danger" },
};
export const PAGO_META: Record<EstadoPago, { label: string; tone: Tone }> = {
  pendiente: { label: "Por verificar", tone: "warning" },
  confirmado: { label: "Confirmado", tone: "success" },
  rechazado: { label: "Rechazado", tone: "danger" },
};
export const METODOS_PAGO = [
  { value: "qr", label: "QR" },
  { value: "transferencia", label: "Transferencia" },
  { value: "efectivo", label: "Efectivo" },
] as const;
