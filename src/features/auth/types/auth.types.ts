export interface AuthFormValues {
  nombreCompleto: string;
  telefono: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type FormErrors = Partial<Record<keyof AuthFormValues, string>> & {
  general?: string;
};

export interface DatosRegistro {
  nombreCompleto?: string;
  telefono?: string;
}

export interface SignUpResult {
  needsEmailConfirmation: boolean;
}

export type SpinSpeed = "slow" | "fast" | "none";