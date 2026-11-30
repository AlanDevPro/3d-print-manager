import { useAuth } from "@/context/AuthContext";
import { ConfiguracionTallerProvider } from "@/context/ConfiguracionTallerContext";
import { EmpresaProvider } from "@/context/EmpresaContext";
import React from "react";

interface AppDataProviderProps {
  userId: string | null;
  children: React.ReactNode;
}

export function AppDataProvider({ userId, children }: AppDataProviderProps) {
  const { initialized, isAuthenticated } = useAuth();

  // Solo pasamos un userId activo cuando la sesión está resuelta y autenticada
  const effectiveUserId = initialized && isAuthenticated ? userId : null;

  return (
    <EmpresaProvider userId={effectiveUserId}>
      <ConfiguracionTallerProvider userId={effectiveUserId}>
        {children}
      </ConfiguracionTallerProvider>
    </EmpresaProvider>
  );
}
