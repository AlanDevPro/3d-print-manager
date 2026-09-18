// src/services/notifications/pushNotificationsService.ts

import Constants from "expo-constants";
import * as Device from "expo-device";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { supabase } from "../../../supabase/client";

// Importación segura para evitar fallos en entornos no soportados
let Notifications: typeof import("expo-notifications") | null = null;

try {
  Notifications = require("expo-notifications");
  if (Notifications && Constants.executionEnvironment !== "storeClient") {
    Notifications.setNotificationHandler({
      handleNotification: async (): Promise<any> => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  }
} catch (e) {
  console.warn(
    "Las notificaciones no son totalmente compatibles en este entorno.",
    e,
  );
}

/**
 * Configura el canal de notificaciones predeterminado para Android.
 * Se omite la propiedad 'sound' para que Android utilice su sonido de sistema por defecto.
 */
export async function configurarCanalAndroid() {
  if (Platform.OS === "android" && Notifications) {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Notificaciones de Taller",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }
}

/**
 * Registra o actualiza el Push Token del dispositivo actual en Supabase.
 */
export async function registrarPushToken(userId: string, empresaId: string) {
  if (Constants.executionEnvironment === "storeClient") {
    console.log("Las notificaciones push están deshabilitadas en Expo Go.");
    return;
  }

  const notifs = Notifications;
  if (!Device.isDevice || !notifs) {
    console.log("Se requiere un dispositivo físico para notificaciones Push.");
    return;
  }

  try {
    const { status: existingStatus } = await notifs.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await notifs.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Permiso de notificaciones denegado.");
      return;
    }

    // Extraer de forma robusta el projectId de EAS configurado en app.json
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      console.error(
        "No se encontró el projectId de EAS en la configuración del proyecto.",
      );
      return;
    }

    // Obtener el token de Expo enviando explícitamente el projectId de EAS
    const tokenData = await notifs.getExpoPushTokenAsync({
      projectId: projectId,
    });
    const expoPushToken = tokenData.data;

    // Guardar o actualizar en Supabase el token vinculado al usuario y taller
    const { error } = await supabase.from("push_tokens").upsert(
      {
        user_id: userId,
        empresa_id: empresaId,
        expo_push_token: expoPushToken,
      },
      { onConflict: "expo_push_token" },
    );

    if (error) {
      console.error("Error al guardar el push token en Supabase:", error);
    } else {
      console.log("Push token registrado exitosamente:", expoPushToken);
    }
  } catch (error) {
    console.error("Excepción al registrar el token push:", error);
  }
}

/**
 * Hook auxiliar para configurar los listeners de notificaciones (clics y recepción en primer plano)
 */
export function usePushNotificationsSetup(
  onNotificationClick?: (data: any) => void,
) {
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    if (!Notifications || Constants.executionEnvironment === "storeClient")
      return;

    // Se dispara cuando llega una notificación mientras la app está abierta
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Notificación recibida en primer plano:", notification);
      });

    // Se dispara cuando el usuario interactúa con la notificación
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        console.log("Usuario hizo clic en la notificación:", data);
        if (onNotificationClick) {
          onNotificationClick(data);
        }
      });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [onNotificationClick]);
}
