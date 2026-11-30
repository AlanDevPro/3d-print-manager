import { useCallback, useState } from "react";

import { mapFormToDatosRegistro } from "../mappers/authMapper";
import {
  loginWithGoogle,
  signInWithEmail,
  signUpWithEmail,
} from "../services/authService";
import type { AuthFormValues, FormErrors } from "../types/auth.types";
import { traducirErrorAuth } from "../utils/authErrors";
import { validateAuthForm } from "../utils/authValidation";

const INITIAL_VALUES: AuthFormValues = {
  nombreCompleto: "",
  telefono: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export function useAuthForm() {
  const [isRegister, setIsRegister] = useState(false);
  const [values, setValues] = useState<AuthFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const setField = useCallback(
    (field: keyof AuthFormValues) => (text: string) => {
      setValues((prev) => ({ ...prev, [field]: text }));
      setErrors((prev) =>
        prev[field] || prev.general
          ? { ...prev, [field]: undefined, general: undefined }
          : prev,
      );
    },
    [],
  );

  const toggleMode = useCallback(() => {
    setIsRegister((prev) => !prev);
    setErrors({});
    setInfoMessage(null);
  }, []);

  const submit = useCallback(async () => {
    const validationErrors = validateAuthForm(isRegister, values);
    setErrors(validationErrors);
    setInfoMessage(null);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      setLoading(true);
      const email = values.email.trim();

      if (isRegister) {
        const result = await signUpWithEmail(
          email,
          values.password,
          mapFormToDatosRegistro(values),
        );

        if (result.needsEmailConfirmation) {
          setInfoMessage(
            "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.",
          );
          setIsRegister(false);
          setValues((prev) => ({
            ...INITIAL_VALUES,
            email: prev.email,
          }));
        }
      } else {
        await signInWithEmail(email, values.password);
      }
    } catch (err) {
      setErrors({
        general: traducirErrorAuth(err, "Ocurrió un error inesperado"),
      });
    } finally {
      setLoading(false);
    }
  }, [isRegister, values]);

  const googleLogin = useCallback(async () => {
    try {
      setLoading(true);
      setErrors({});
      setInfoMessage(null);
      await loginWithGoogle();
    } catch (err) {
      setErrors({
        general: traducirErrorAuth(
          err,
          "No se pudo iniciar sesión con Google",
        ),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    isRegister,
    values,
    errors,
    infoMessage,
    loading,
    showPassword,
    showConfirmPassword,
    setField,
    toggleMode,
    submit,
    googleLogin,
    toggleShowPassword: () => setShowPassword((p) => !p),
    toggleShowConfirmPassword: () => setShowConfirmPassword((p) => !p),
  };
}