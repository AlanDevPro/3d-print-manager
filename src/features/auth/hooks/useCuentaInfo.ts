import { useAuth } from "@/context/AuthContext";
import { useMemo } from "react";
import { mapPerfilContextoToAccount } from "../mappers/perfilMapper";
import type { AccountInfo } from "../types";

/** Datos de la cuenta ya normalizados para la UI. */
export function useCuentaInfo(): AccountInfo {
  const { user, profile } = useAuth();
  return useMemo(
    () => mapPerfilContextoToAccount(profile, user),
    [profile, user],
  );
}
