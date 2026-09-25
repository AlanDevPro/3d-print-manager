//src/services/supabase/client.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import "react-native-url-polyfill/auto";

// Cargamos las credenciales desde las variables de entorno de forma profesional
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://eurxkbnxqblgxmcviygg.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV1cnhrYm54cWJsZ3htY3ZpeWdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0NTI2NTYsImV4cCI6MjEwMjAyODY1Nn0.M0tJsAaZm1NQVNoNeASy9YhpH1F4V-LDtvCUIs_q08c";

const isClient = typeof window !== "undefined" || Platform.OS !== "web";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: isClient ? AsyncStorage : undefined,
    autoRefreshToken: isClient,
    persistSession: isClient,
    detectSessionInUrl: isClient,
  },
  realtime: {
    // Timeout ampliado para conexiones móviles inestables
    timeout: 30000,
  },
});

/* ============================================================================
   GESTIÓN PROFESIONAL DEL CICLO DE VIDA (REACT NATIVE APPSTATE)
   Evita el error de "channel error: transport failure" al minimizar o retomar la app.
   ============================================================================ */
if (isClient) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      // La app vuelve a primer plano: reanudamos el refresco de token y el socket de Realtime
      supabase.auth.startAutoRefresh();

      try {
        // Verificamos si el socket está desconectado antes de forzar la reconexión
        if (
          supabase.realtime &&
          typeof supabase.realtime.isConnected === "function"
        ) {
          if (!supabase.realtime.isConnected()) {
            supabase.realtime.connect();
          }
        } else {
          // Fallback seguro por si el método de verificación varía según la versión del SDK
          supabase.realtime.connect();
        }
      } catch (e) {
        console.log(
          "[Supabase Realtime] Error al reconectar en foreground:",
          e,
        );
      }
    } else if (state === "background" || state === "inactive") {
      // La app pasa a segundo plano: detenemos procesos de red para evitar fallos de transporte
      supabase.auth.stopAutoRefresh();

      try {
        if (
          supabase.realtime &&
          typeof supabase.realtime.disconnect === "function"
        ) {
          supabase.realtime.disconnect();
        }
      } catch (e) {
        console.log(
          "[Supabase Realtime] Error al desconectar en background:",
          e,
        );
      }
    }
  });
}
