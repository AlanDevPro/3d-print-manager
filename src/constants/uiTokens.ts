// Único lugar para ajustar tamaños, radios y transparencias de la UI compartida.
// Los colores salen del theme (useTheme) y de @/constants/colors.

/** Sufijos hex de opacidad para concatenar a un color de 6 dígitos (#RRGGBB). */
export const ALPHA = {
  suave: "1A", // fondos de iconos / pills
  relleno: "15", // fondo de filtro activo
  borde: "40", // bordes sutiles
  alerta: "12",
  placeholder: "80",
} as const;

export const conAlpha = (color: string, alpha: string) => `${color}${alpha}`;

export const UI = {
  espaciado: {
    pantalla: 16,
    seccion: 14,
    entreCards: 10,
  },
  radio: {
    control: 10,
    tarjeta: 16,
    icono: 9,
    pill: 8,
  },
  control: {
    alto: 42,
    icono: 18,
    headerBoton: 36,
  },
  tipografia: {
    titulo: 22,
    descripcion: 12,
  },
} as const;
