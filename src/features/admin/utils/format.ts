// src/features/admin/utils/format.ts
import { Linking } from "react-native";

const p2 = (n: number) => String(n).padStart(2, "0");

export function formatMoneda(monto: number, moneda = "BOB"): string {
  const prefijo = moneda === "BOB" ? "Bs" : moneda;
  return `${prefijo} ${monto.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatFecha(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatFechaHora(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${formatFecha(iso)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

export function textoVencimiento(dias: number | null): string {
  if (dias === null) return "Sin vencimiento";
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  if (dias > 1) return `Vence en ${dias} días`;
  return `Venció hace ${Math.abs(dias)} ${Math.abs(dias) === 1 ? "día" : "días"}`;
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return "?";
  return (partes[0][0] + (partes[1]?.[0] ?? "")).toUpperCase();
}

export function limpiarTelefono(tel: string): string {
  return tel.replace(/[^\d]/g, "");
}

/** Abre WhatsApp. Si el número tiene 8 dígitos se asume Bolivia (+591). */
export function abrirWhatsApp(telefono: string, mensaje = ""): Promise<void> {
  let n = limpiarTelefono(telefono);
  if (n.length === 8) n = `591${n}`;
  return Linking.openURL(`https://wa.me/${n}?text=${encodeURIComponent(mensaje)}`);
}

export function llamar(telefono: string): Promise<void> {
  return Linking.openURL(`tel:${limpiarTelefono(telefono)}`);
}

export function textoAccion(accion: string): string {
  const mapa: Record<string, string> = {
    solicitud_aprobada: "Solicitud aprobada", solicitud_rechazada: "Solicitud rechazada",
    pago_confirmado: "Pago confirmado", pago_rechazado: "Pago rechazado",
    empresa_suspendida: "Empresa suspendida", empresa_reactivada: "Empresa reactivada",
    suscripcion_extendida: "Suscripción extendida", usuario_bloqueado: "Usuario bloqueado",
    usuario_activado: "Usuario activado",
  };
  return mapa[accion] ?? accion;
}
