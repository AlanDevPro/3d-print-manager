import { useEmpresaActual } from "@/context/EmpresaContext";
import \* as Notifications from "expo-notifications";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
fetchNotificaciones,
marcarNotificacionLeida,
marcarTodasLeidas,
suscribirNotificaciones,
} from "../services/notificacionesService";
import { Notificacion } from "../types";

export function useNotificaciones() {
const { empresaId } = useEmpresaActual();
const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
const [cargando, setCargando] = useState(true);

const cargar = useCallback(async () => {
if (!empresaId) {
setCargando(false);
return;
}
try {
const data = await fetchNotificaciones(empresaId);
setNotificaciones(data);
} finally {
setCargando(false);
}
}, [empresaId]);

useEffect(() => {
cargar();
if (!empresaId) return;

    const unsubscribe = suscribirNotificaciones(empresaId, (nueva) => {
      setNotificaciones((prev) => [nueva, ...prev]);

      // Si la app está en primer plano, mostramos también un banner local
      Notifications.scheduleNotificationAsync({
        content: { title: nueva.titulo, body: nueva.cuerpo, data: nueva.data },
        trigger: null,
      });
    });

    return unsubscribe;

}, [empresaId, cargar]);

const noLeidas = useMemo(
() => notificaciones.filter((n) => !n.leida).length,
[notificaciones],
);

const marcarLeida = useCallback(async (id: string) => {
setNotificaciones((prev) =>
prev.map((n) => (n.id === id ? { ...n, leida: true } : n)),
);
await marcarNotificacionLeida(id);
}, []);

const marcarTodo = useCallback(async () => {
if (!empresaId) return;
setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
await marcarTodasLeidas(empresaId);
}, [empresaId]);

return {
notificaciones,
cargando,
noLeidas,
marcarLeida,
marcarTodo,
recargar: cargar,
};
}

import { supabase } from "../../../../supabase/client";
import { Notificacion, NotificacionRow } from "../types";

function mapRow(row: NotificacionRow): Notificacion {
return {
id: row.id,
empresaId: row.empresa_id,
pedidoId: row.pedido_id,
tipo: row.tipo,
titulo: row.titulo,
cuerpo: row.cuerpo,
data: row.data ?? {},
leida: row.leida,
createdAt: row.created_at,
};
}

export async function fetchNotificaciones(
empresaId: string,
limit = 30,
): Promise<Notificacion[]> {
const { data, error } = await supabase
.from("notificaciones")
.select("\*")
.eq("empresa_id", empresaId)
.order("created_at", { ascending: false })
.limit(limit);

if (error) throw error;
return (data as NotificacionRow[]).map(mapRow);
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
const { error } = await supabase
.from("notificaciones")
.update({ leida: true })
.eq("id", id);

if (error) throw error;
}

export async function marcarTodasLeidas(empresaId: string): Promise<void> {
const { error } = await supabase
.from("notificaciones")
.update({ leida: true })
.eq("empresa_id", empresaId)
.eq("leida", false);

if (error) throw error;
}

export function suscribirNotificaciones(
empresaId: string,
onNueva: (n: Notificacion) => void,
) {
const channel = supabase
.channel(`notificaciones-realtime-${empresaId}`)
.on(
"postgres_changes",
{
event: "INSERT",
schema: "public",
table: "notificaciones",
filter: `empresa_id=eq.${empresaId}`,
},
(payload) => onNueva(mapRow(payload.new as NotificacionRow)),
)
.subscribe();

return () => {
supabase.removeChannel(channel);
};
}

export type TipoNotificacion =
| "comprobante_subido"
| "pago_verificado"
| "ingreso_anticipo"
| "ingreso_pago_final"
| "egreso_perdida_material"
| "impresion_completada"
| "impresion_fallida"
| "pedido_listo"
| "pedido_entregado";

export interface Notificacion {
id: string;
empresaId: string;
pedidoId: string | null;
tipo: TipoNotificacion;
titulo: string;
cuerpo: string;
data: Record<string, any>;
leida: boolean;
createdAt: string;
}

export interface NotificacionRow {
id: string;
empresa_id: string;
pedido_id: string | null;
tipo: TipoNotificacion;
titulo: string;
cuerpo: string;
data: Record<string, any>;
leida: boolean;
created_at: string;
}

// app/\_layout.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Slot, useRouter, useSegments } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "../src/context/AuthContext";
import { ConfiguracionTallerProvider } from "../src/context/ConfiguracionTallerContext";
import { EmpresaProvider, useEmpresa } from "../src/context/EmpresaContext";
import { ThemeProvider } from "../src/context/ThemeContext";
import { useAuth } from "../src/features/auth/hooks/useAuth";
import { useTheme } from "../src/hooks/useTheme";

// Importa las funciones del servicio de notificaciones
import {
configurarCanalAndroid,
registrarPushToken,
usePushNotificationsSetup,
} from "../src/services/notifications/pushNotificationsService";

const queryClient = new QueryClient({
defaultOptions: {
queries: {
retry: 2,
staleTime: 1000 _ 60 _ 5,
},
},
});

function ConfiguredTallerProvider({ children }: { children: React.ReactNode }) {
const { empresa } = useEmpresa();
const empresaId = empresa?.id ?? null;

return (
<ConfiguracionTallerProvider empresaId={empresaId}>
{children}
</ConfiguracionTallerProvider>
);
}

/\*\*

- COMPONENTE AUXILIAR DE NOTIFICACIONES
- Se ejecuta solo cuando el usuario está autenticado y su empresa está lista.
- Se encarga de inicializar el canal de Android, registrar el token Push y escuchar clics.
  \*/
  function NotificationManager({ userId }: { userId: string }) {
  const { empresa } = useEmpresa();
  const router = useRouter();

// 1. CONFIGURAR CANAL DE ANDROID AL INICIAR
useEffect(() => {
configurarCanalAndroid();
}, []);

// 2. ESCUCHAR CLICS EN NOTIFICACIONES
usePushNotificationsSetup((data: any) => {
// Cuando el usuario hace clic en la notificación, la app lo redirige al detalle del pedido.
// Usamos `as any` para evitar que Expo Router bloquee la ruta dinámica por tipado estricto.
if (data?.pedido_id) {
router.push(`/pedidos/${data.pedido_id}` as any);
}
});

// 3. REGISTRAR O ACTUALIZAR EL PUSH TOKEN AUTOMÁTICAMENTE
useEffect(() => {
if (userId && empresa?.id) {
registrarPushToken(userId, empresa.id);
}
}, [userId, empresa?.id]);

return null; // Componente puramente lógico, no renderiza UI
}

function RootNavigation() {
const { session, user, initialized } = useAuth();
const { theme } = useTheme();
const router = useRouter();
const segments = useSegments();

useEffect(() => {
if (!initialized) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (session && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    }

}, [session, initialized, segments, router]);

if (!initialized) {
return (
<View
style={[styles.loaderContainer, { backgroundColor: theme.bgPrimary }]} >
<ActivityIndicator size="large" color={theme.primary} />
</View>
);
}

const userId = session?.user?.id ?? user?.id ?? null;

return (
<EmpresaProvider userId={userId}>
<ConfiguredTallerProvider>
{/_ Si hay un usuario con sesión, activamos el gestor de notificaciones _/}
{userId && <NotificationManager userId={userId} />}
<Slot />
</ConfiguredTallerProvider>
</EmpresaProvider>
);
}

export default function RootLayout() {
return (
<QueryClientProvider client={queryClient}>
<GestureHandlerRootView style={styles.rootContainer}>
<ThemeProvider>
<AuthProvider>
<RootNavigation />
</AuthProvider>
</ThemeProvider>
</GestureHandlerRootView>
</QueryClientProvider>
);
}

const styles = StyleSheet.create({
rootContainer: {
flex: 1,
},
loaderContainer: {
flex: 1,
justifyContent: "center",
alignItems: "center",
},
});

import Constants from "expo-constants";
import \* as Device from "expo-device";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { supabase } from "../../../supabase/client";

// Importación segura para evitar fallos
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

/\*\*

- Configura el canal de notificaciones predeterminado para Android.
- Se omite la propiedad 'sound' para que Android utilice su sonido de sistema por defecto sin buscar archivos locales.
  \*/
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

/\*\*

- Registra o actualiza el Push Token del dispositivo actual en Supabase.
  \*/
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

    // Obtener el token de Expo (requiere proyecto configurado con EAS)
    const tokenData = await notifs.getExpoPushTokenAsync({
      // projectId opcional si está en app.json, pero recomendado
    });
    const expoPushToken = tokenData.data;

    // Guardar en Supabase vinculado al usuario y empresa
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

/\*\*

- Hook auxiliar para configurar los listeners de notificaciones (clics y recepción)
  \*/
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

    // Se dispara cuando el usuario hace TAP/clic en la notificación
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

declare
v_token record;
begin
-- 1. Guardar la notificación en la base de datos (historial interno)
insert into public.notificaciones (empresa_id, pedido_id, tipo, titulo, cuerpo, data)
values (p_empresa_id, p_pedido_id, p_tipo, p_titulo, p_cuerpo, p_data);

-- 2. Enviar la notificación Push externa a través de Expo usando pg_net
-- Iteramos sobre todos los tokens de los celulares registrados para esta empresa
for v_token in
select expo_push_token
from public.push_tokens
where empresa_id = p_empresa_id
loop
-- Verificamos que el token tenga un formato válido de Expo
if v_token.expo_push_token is not null and (v_token.expo_push_token like 'ExponentPushToken[%' or v_token.expo_push_token like 'Expo[%') then

      perform
        net.http_post(
          url := 'https://exp.host/--/api/v2/push/send',
          headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb,
          body := jsonb_build_object(
            'to', v_token.expo_push_token,
            'title', p_titulo,
            'body', p_cuerpo,
            'sound', 'default',
            'priority', 'high',
            'data', jsonb_build_object(
              'pedido_id', p_pedido_id,
              'tipo', p_tipo,
              'extra', p_data
            )
          )::text
        );

    end if;

end loop;

exception when others then
-- Manejo de errores defensivo: si la red falla o Expo no responde,
-- la base de datos registra una advertencia pero NUNCA bloquea ni cancela el pedido o pago del usuario.
raise warning 'Error al despachar la notificación push a Expo: %', SQLERRM;
end;

y tengo este triger: trigger-enviar-push

si tengo todos estos codigos y funciones explicame detalladamente por que ya no funcionan mi notifiaciones por qu antes mo funcionanban pero a ahora no me funcionan las notificaciones ya on me envia mi app notificaiones explicame detalladamente por que pasa esto y que archivo tengo que modificar o revisara para entender por que ya no se me muestran mis notificaciones
