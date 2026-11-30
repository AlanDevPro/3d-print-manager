// src/features/auth/utils/contactoAdmin.ts
import { Linking } from "react-native";

export const CONTACTO_ADMIN = {
  email: process.env.EXPO_PUBLIC_ADMIN_EMAIL ?? "alanlimachivillarroel@gmail.com",
  codigoPais: "591",
  telefono: process.env.EXPO_PUBLIC_ADMIN_WHATSAPP ?? "67656434",
  telefonoMostrar: "+591 67656434",
} as const;

export interface DatosSolicitante {
  nombre?: string | null;
  email?: string | null;
}

const ASUNTO = "Solicitud de acceso como propietario - Cotizador 3D";

export function buildMensajeSolicitud(datos: DatosSolicitante): string {
  return [
    "Hola, buen día.",
    "",
    "Deseo solicitar acceso como PROPIETARIO en la aplicación Cotizador 3D para registrar mi propia empresa.",
    "",
    `Nombre: ${datos.nombre?.trim() || "(sin especificar)"}`,
    `Correo de mi cuenta: ${datos.email?.trim() || "(sin especificar)"}`,
    "",
    "Quedo atento a su respuesta. Gracias.",
  ].join("\n");
}

export async function abrirSolicitudPorEmail(datos: DatosSolicitante) {
  const url =
    `mailto:${CONTACTO_ADMIN.email}` +
    `?subject=${encodeURIComponent(ASUNTO)}` +
    `&body=${encodeURIComponent(buildMensajeSolicitud(datos))}`;
  await Linking.openURL(url);
}

export async function abrirSolicitudPorWhatsApp(datos: DatosSolicitante) {
  const url =
    `https://wa.me/${CONTACTO_ADMIN.codigoPais}${CONTACTO_ADMIN.telefono}` +
    `?text=${encodeURIComponent(buildMensajeSolicitud(datos))}`;
  await Linking.openURL(url);
}

export const abrirCorreoAdmin = () =>
  Linking.openURL(`mailto:${CONTACTO_ADMIN.email}`);

export const abrirLlamadaAdmin = () =>
  Linking.openURL(`tel:+${CONTACTO_ADMIN.codigoPais}${CONTACTO_ADMIN.telefono}`);