import type { AuthFormValues, FormErrors } from "../types/auth.types";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[0-9]{7,15}$/;

export function validateAuthForm(
  isRegister: boolean,
  values: AuthFormValues,
): FormErrors {
  const errors: FormErrors = {};

  if (isRegister && values.nombreCompleto.trim().length < 3) {
    errors.nombreCompleto = "Ingresa tu nombre completo";
  }

  if (isRegister && !PHONE_REGEX.test(values.telefono.trim())) {
    errors.telefono = "Teléfono inválido (mín. 7 dígitos)";
  }

  if (!values.email.trim()) {
    errors.email = "El correo electrónico es obligatorio";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Ingresa un correo electrónico válido";
  }

  if (!values.password) {
    errors.password = "La contraseña es obligatoria";
  } else if (values.password.length < 6) {
    errors.password = "Debe tener al menos 6 caracteres";
  }

  if (isRegister) {
    if (!values.confirmPassword) {
      errors.confirmPassword = "Confirma tu contraseña";
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = "Las contraseñas no coinciden";
    }
  }

  return errors;
}