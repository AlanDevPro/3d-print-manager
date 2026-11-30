import { useAcceso } from "@/context/AccesoContext";
import {
  PantallaErrorAcceso,
  PantallaVerificando,
} from "@/features/auth/components/PantallasAcceso";
import { Href, Redirect } from "expo-router";
import React from "react";

/**
 * Envuelve las rutas protegidas. Los hijos NO se montan hasta que el
 * acceso esté confirmado, por lo que nunca se ve (ni se consulta) la app
 * antes de tiempo.
 */
export default function RequiereAcceso({
  children,
}: {
  children: React.ReactNode;
}) {
  const { estado, acceso, error, refrescar } = useAcceso();

  if (estado === "permitido") {
    if (!acceso?.membresiaActiva) {
      return (
        <>
          <Redirect href={"/(auth)/sin-empresa" as Href} />
          <PantallaVerificando mensaje="Verificando empresa..." />
        </>
      );
    }
    return <>{children}</>;
  }

  if (estado === "sin_sesion") {
    return (
      <>
        <Redirect href={"/(auth)/login" as Href} />
        <PantallaVerificando mensaje="Preparando tu sesión..." />
      </>
    );
  }

  if (estado === "error") {
    return <PantallaErrorAcceso error={error} onReintentar={refrescar} />;
  }

  // estado === "cargando"
  return <PantallaVerificando />;
}
