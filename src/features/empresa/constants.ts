// Campos que edita cada sección. Deben ser constantes de módulo (referencia estable).
export const CAMPOS_LOGO = ["logoUrl"] as const;
export const CAMPOS_IDENTIDAD = ["nombreComercial", "nit"] as const;
export const CAMPOS_FISCAL = [
  "razonSocial",
  "direccionFiscal",
  "ciudad",
] as const;
export const CAMPOS_CONTACTO = [
  "whatsapp",
  "instagram",
  "facebook",
  "sitioWeb",
] as const;
export const CAMPOS_GARANTIA = ["garantia"] as const;
