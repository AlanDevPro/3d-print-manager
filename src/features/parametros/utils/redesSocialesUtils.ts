export type RedSocialId =
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "youtube"
  | "linkedin"
  | "x"
  | "web";

export interface RedSocialMeta {
  id: RedSocialId;
  nombre: string;
  /** Nombre de glifo de Ionicons (logos oficiales de cada marca). */
  icono: string;
  color: string;
  placeholder: string;
  teclado: "phone-pad" | "url";
}

export const CODIGO_PAIS_DEFECTO = "591"; // Bolivia

export const REDES_SOCIALES: RedSocialMeta[] = [
  {
    id: "whatsapp",
    nombre: "WhatsApp",
    icono: "logo-whatsapp",
    color: "#25D366",
    placeholder: "Número. Ej: 71234567",
    teclado: "phone-pad",
  },
  {
    id: "instagram",
    nombre: "Instagram",
    icono: "logo-instagram",
    color: "#E4405F",
    placeholder: "@usuario o enlace del perfil",
    teclado: "url",
  },
  {
    id: "facebook",
    nombre: "Facebook",
    icono: "logo-facebook",
    color: "#1877F2",
    placeholder: "Enlace de la página o usuario",
    teclado: "url",
  },
  {
    id: "tiktok",
    nombre: "TikTok",
    icono: "logo-tiktok",
    color: "#010101",
    placeholder: "@usuario o enlace del perfil",
    teclado: "url",
  },
  {
    id: "youtube",
    nombre: "YouTube",
    icono: "logo-youtube",
    color: "#FF0000",
    placeholder: "@canal o enlace del canal",
    teclado: "url",
  },
  {
    id: "linkedin",
    nombre: "LinkedIn",
    icono: "logo-linkedin",
    color: "#0A66C2",
    placeholder: "Enlace del perfil o empresa",
    teclado: "url",
  },
  {
    id: "x",
    nombre: "X (Twitter)",
    icono: "logo-twitter",
    color: "#14171A",
    placeholder: "@usuario o enlace del perfil",
    teclado: "url",
  },
  {
    id: "web",
    nombre: "Sitio web",
    icono: "globe-outline",
    color: "#6B7280",
    placeholder: "https://mi-sitio.com",
    teclado: "url",
  },
];

const META_POR_DEFECTO = REDES_SOCIALES[REDES_SOCIALES.length - 1];

export function obtenerMetaRed(nombre: string): RedSocialMeta {
  const clave = (nombre ?? "").toLowerCase();
  return REDES_SOCIALES.find((r) => r.id === clave) ?? META_POR_DEFECTO;
}

const esUrlAbsoluta = (v: string) => /^https?:\/\//i.test(v);

const quitarArroba = (v: string) => v.replace(/^@+/, "");

const quitarDominio = (v: string, dominioRegex: RegExp) =>
  v.replace(/^(https?:\/\/)?(www\.)?/i, "").replace(dominioRegex, "");

/**
 * Convierte lo que escribe el usuario (número, @usuario o URL parcial)
 * en una URL final válida. Devuelve "" si no hay valor.
 */
export function normalizarUrlRed(nombre: string, valor: string): string {
  const v = (valor ?? "").trim();
  if (!v) return "";
  if (esUrlAbsoluta(v)) return v;

  switch ((nombre ?? "").toLowerCase()) {
    case "whatsapp": {
      let digitos = v.replace(/\D/g, "");
      if (!digitos) return "";
      if (digitos.length <= 8) digitos = `${CODIGO_PAIS_DEFECTO}${digitos}`;
      return `https://wa.me/${digitos}`;
    }
    case "instagram": {
      const user = quitarArroba(quitarDominio(v, /^instagram\.com\//i));
      return user ? `https://instagram.com/${user.replace(/\/$/, "")}` : "";
    }
    case "facebook": {
      if (/facebook\.com|fb\.com|fb\.me/i.test(v)) return `https://${v}`;
      return `https://facebook.com/${quitarArroba(v)}`;
    }
    case "tiktok": {
      const user = quitarArroba(quitarDominio(v, /^tiktok\.com\/@?/i));
      return user ? `https://www.tiktok.com/@${user.replace(/\/$/, "")}` : "";
    }
    case "youtube": {
      if (/youtube\.com|youtu\.be/i.test(v)) return `https://${v}`;
      return `https://youtube.com/@${quitarArroba(v)}`;
    }
    case "linkedin": {
      if (/linkedin\.com/i.test(v)) return `https://${v}`;
      return `https://linkedin.com/in/${quitarArroba(v)}`;
    }
    case "x": {
      const user = quitarArroba(quitarDominio(v, /^(x|twitter)\.com\//i));
      return user ? `https://x.com/${user.replace(/\/$/, "")}` : "";
    }
    default:
      return v.includes(".") ? `https://${v}` : v;
  }
}
