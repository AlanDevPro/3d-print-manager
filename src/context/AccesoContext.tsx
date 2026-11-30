// src/context/AccesoContext.tsx
import React, { createContext, useContext } from "react";

import { useAccesoUsuario } from "@/features/auth/hooks/useAccesoUsuario";
import type { AccesoState } from "@/features/auth/types/acceso.types";

const AccesoContext = createContext<AccesoState | null>(null);

export function AccesoProvider({ children }: { children: React.ReactNode }) {
  const value = useAccesoUsuario();
  return <AccesoContext.Provider value={value}>{children}</AccesoContext.Provider>;
}

export function useAcceso(): AccesoState {
  const ctx = useContext(AccesoContext);
  if (!ctx) throw new Error("useAcceso debe usarse dentro de <AccesoProvider>");
  return ctx;
}