import type { AuthFormValues, DatosRegistro } from "../types/auth.types";

export function mapFormToDatosRegistro(values: AuthFormValues): DatosRegistro {
  return {
    nombreCompleto: values.nombreCompleto.trim(),
    telefono: values.telefono.trim(),
  };
}

/** Metadata que el trigger handle_new_user lee desde raw_user_meta_data */
export function mapDatosRegistroToMetadata(datos?: DatosRegistro) {
  return {
    full_name: datos?.nombreCompleto,
    telefono: datos?.telefono,
  };
}