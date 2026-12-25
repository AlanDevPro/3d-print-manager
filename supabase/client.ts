import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import "react-native-url-polyfill/auto";

const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://eurxkbnxqblgxmcviygg.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV1cnhrYm54cWJsZ3htY3ZpeWdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0NTI2NTYsImV4cCI6MjEwMjAyODY1Nn0.M0tJsAaZm1NQVNoNeASy9YhpH1F4V-LDtvCUIs_q08c";

const isWeb = Platform.OS === "web";
const isBrowser = isWeb && typeof window !== "undefined";
const isNativeClient = !isWeb;

const HybridStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (isWeb) {
      if (typeof window === "undefined") return null;
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (isWeb) {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Ignorar errores de almacenamiento restringido en navegador
      }
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (isWeb) {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignorar errores de almacenamiento restringido en navegador
      }
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

const globalForSupabase = globalThis as typeof globalThis & {
  __cotizadorSupabaseClient?: SupabaseClient;
  __cotizadorSupabaseLifecycleBound?: boolean;
};

export const supabase: SupabaseClient =
  globalForSupabase.__cotizadorSupabaseClient ??
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: HybridStorage,
      autoRefreshToken: isNativeClient || isBrowser,
      persistSession: isNativeClient || isBrowser,
      detectSessionInUrl: isWeb,
    },
    realtime: {
      timeout: 30000,
    },
  });

if (isBrowser) {
  globalForSupabase.__cotizadorSupabaseClient = supabase;
}

const handleAppForeground = () => {
  supabase.auth.startAutoRefresh();
  try {
    if (
      supabase.realtime &&
      typeof supabase.realtime.isConnected === "function"
    ) {
      if (!supabase.realtime.isConnected()) {
        supabase.realtime.connect();
      }
    } else {
      supabase.realtime?.connect();
    }
  } catch (e) {
    console.log("[Supabase Realtime] Error al reconectar:", e);
  }
};

const handleAppBackground = () => {
  supabase.auth.stopAutoRefresh();
  try {
    if (
      supabase.realtime &&
      typeof supabase.realtime.disconnect === "function"
    ) {
      supabase.realtime.disconnect();
    }
  } catch (e) {
    console.log("[Supabase Realtime] Error al desconectar:", e);
  }
};

if (!globalForSupabase.__cotizadorSupabaseLifecycleBound) {
  globalForSupabase.__cotizadorSupabaseLifecycleBound = true;

  if (isNativeClient) {
    AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        handleAppForeground();
      } else if (nextState === "background" || nextState === "inactive") {
        handleAppBackground();
      }
    });
  } else if (isBrowser && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        handleAppForeground();
      } else {
        handleAppBackground();
      }
    });
  }
}
