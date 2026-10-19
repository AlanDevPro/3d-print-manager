// src/features/pedidos/components/modal/ClienteSeccion.tsx
import * as Linking from "expo-linking";
import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Pedido } from "../../types";
import { AccionBoton } from "./AccionBoton";
import { FilaDetalle } from "./FilaDetalle";
import { SeccionModal } from "./SeccionModal";

interface ClienteSeccionProps {
  theme: any;
  pedido: Pedido;
  ubicacionLocalUrl: string | null; // Viene de empresas.ubicacion_url
  onLlamar: () => void;
  onWhatsapp: () => void;
}

export function ClienteSeccion({
  theme,
  pedido,
  ubicacionLocalUrl,
  onLlamar,
  onWhatsapp,
}: ClienteSeccionProps) {
  // 🛠️ FIX: Uso seguro de encadenamiento opcional (?.) para evitar caídas si pedido.envio es undefined
  const esRecoger = pedido?.envio?.tipo === "recoger";
  const ubicacionEnvioUrl = pedido?.envio?.ubicacionUrl;

  const handleTercerBoton = () => {
    if (!pedido?.cliente?.telefono) {
      Alert.alert(
        "Aviso",
        "El cliente no cuenta con un número de teléfono registrado.",
      );
      return;
    }
    const numero = pedido.cliente.telefono.replace(/[^0-9]/g, "");

    if (esRecoger) {
      // 1. Recoger en local: enviar la ubicación del local al cliente
      if (!ubicacionLocalUrl) {
        Alert.alert(
          "Aviso",
          "La empresa no tiene configurada una ubicación de local.",
        );
        return;
      }
      const mensaje = `Hola ${pedido?.cliente?.nombre ?? "Cliente"}, aquí tienes la ubicación de nuestro local para recoger tu pedido: ${ubicacionLocalUrl}`;
      Linking.openURL(
        `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
      );
    } else {
      // 2. Envío a domicilio: abrir WhatsApp con la ubicación de entrega exacta o dirección
      const direccionTexto =
        pedido?.cliente?.direccion || "Dirección registrada";
      const destinoEntrega = ubicacionEnvioUrl || direccionTexto;

      const mensaje = `Hola ${pedido?.cliente?.nombre ?? "Cliente"}, te escribo para coordinar la entrega de tu pedido en la siguiente ubicación/dirección: ${destinoEntrega}`;

      Linking.openURL(
        `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
      );
    }
  };

  return (
    <SeccionModal titulo="Cliente" icono="person-outline" theme={theme}>
      <FilaDetalle
        theme={theme}
        label="Nombre"
        valor={pedido?.cliente?.nombre ?? "Sin nombre"}
        icono="person-circle-outline"
      />
      <FilaDetalle
        theme={theme}
        label="Teléfono"
        valor={pedido?.cliente?.telefono ?? "Sin teléfono"}
        icono="call-outline"
      />
      <FilaDetalle
        theme={theme}
        label="Dirección"
        valor={pedido?.envio?.envioDireccion ?? "Sin dirección de envío"}
        icono="location-outline"
      />

      {!!pedido?.cliente?.notas && (
        <FilaDetalle
          theme={theme}
          label="Notas"
          valor={pedido.cliente.notas}
          icono="document-text-outline"
        />
      )}

      <View style={styles.accionesRow}>
        <AccionBoton
          theme={theme}
          icono="call-outline"
          label="Llamar"
          color="#3B82F6"
          onPress={onLlamar}
        />
        <AccionBoton
          theme={theme}
          icono="logo-whatsapp"
          label="WhatsApp"
          color="#25D366"
          onPress={onWhatsapp}
        />
        <AccionBoton
          theme={theme}
          icono={esRecoger ? "storefront-outline" : "logo-whatsapp"}
          label={esRecoger ? "Ubicación local" : "Coordinar entrega"}
          color="#F59E0B"
          onPress={handleTercerBoton}
        />
      </View>
    </SeccionModal>
  );
}

const styles = StyleSheet.create({
  accionesRow: { flexDirection: "row", gap: 8, marginTop: 4 },
});
