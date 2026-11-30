// src/features/auth/components/AccesoGate.tsx
import { useAcceso } from "@/context/AccesoContext";
import {
  PantallaErrorAcceso,
  PantallaVerificando,
} from "@/features/auth/components/PantallasAcceso";
import type { DestinoAcceso } from "@/features/auth/types/acceso.types";
import { Href, useRouter, useSegments } from "expo-router";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";

const RUTA_LOGIN = "/(auth)/login";
const RUTA_SIN_EMPRESA = "/(auth)/sin-empresa";
const RUTA_CREAR_EMPRESA = "/(auth)/crear-empresa";
const RUTA_ADMIN = "/(admin)";
const RUTA_INICIO = "/(tabs)";

const RUTA_POR_DESTINO: Record<DestinoAcceso, string> = {
  PANEL_ADMIN: RUTA_ADMIN,
  CREAR_EMPRESA: RUTA_CREAR_EMPRESA,
  SIN_EMPRESA_SOLICITUD: RUTA_SIN_EMPRESA,
  APP_EMPRESA: RUTA_INICIO,
};

/** ¿La ruta actual ya corresponde al destino? (grupos de expo-router: "(auth)", "(admin)", "(tabs)") */
function estaEnDestino(destino: DestinoAcceso, segments: string[]): boolean {
  const grupo = segments[0];
  switch (destino) {
    case "PANEL_ADMIN":
      return grupo === "(admin)";
    case "CREAR_EMPRESA":
      return segments.includes("crear-empresa");
    case "SIN_EMPRESA_SOLICITUD":
      return segments.includes("sin-empresa");
    case "APP_EMPRESA":
    default:
      return grupo !== "(auth)" && grupo !== "(admin)";
  }
}

export default function AccesoGate() {
  const { estado, acceso, error, refrescar } = useAcceso();
  const router = useRouter();
  const segments = useSegments() as string[];

  const enAuth = segments[0] === "(auth)";

  useEffect(() => {
    if (estado === "sin_sesion") {
      if (!enAuth) router.replace(RUTA_LOGIN as Href);
      return;
    }

    if (estado === "permitido" && acceso && !estaEnDestino(acceso.destino, segments)) {
      router.replace(RUTA_POR_DESTINO[acceso.destino] as Href);
    }
    // `segments` se serializa para no re-disparar el efecto por cambios de referencia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, acceso?.destino, enAuth, segments.join("/"), router]);

  if (estado === "cargando") {
    return (
      <View style={styles.overlay}>
        <PantallaVerificando mensaje="Verificando tu acceso..." />
      </View>
    );
  }

  if (estado === "error") {
    return (
      <View style={styles.overlay}>
        <PantallaErrorAcceso error={error} onReintentar={refrescar} />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 100,
    backgroundColor: "#0B132B",
  },
});