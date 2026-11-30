// src/features/suscripcion/components/SuscripcionGate.tsx
import React from "react";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useAdminColors } from "@/features/admin/constants";
import { useAccesoEmpresa } from "../hooks/useAccesoEmpresa";
import { AccesoBloqueado } from "./AccesoBloqueado";
import { BannerSuscripcion } from "./BannerSuscripcion";

/**
 * Envuelve la app de la empresa. Bloquea a propietario Y empleados cuando
 * la suscripción venció/está suspendida, o cuando su cuenta fue bloqueada.
 * Admin, usuarios sin empresa y errores de red pasan (el RLS sigue protegiendo los datos).
 */
export function SuscripcionGate({ children }: { children: ReactNode }) {
  const c = useAdminColors();
  const { acceso, loading, refrescar } = useAccesoEmpresa();

  if (loading && !acceso) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}><ActivityIndicator color={c.primary} /></View>;
  }
  if (acceso && !acceso.tieneAcceso) {
    return <AccesoBloqueado acceso={acceso} onReintentar={() => void refrescar()} />;
  }
  return (
    <View style={{ flex: 1 }}>
      {acceso && <BannerSuscripcion acceso={acceso} />}
      {children}
    </View>
  );
}
