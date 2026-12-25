import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import { supabase } from "../../../../supabase/client";
import { mapDatosRegistroToMetadata } from "../mappers/authMapper";
import type { DatosRegistro, SignUpResult } from "../types/auth.types";
import { asegurarPerfilCliente } from "./perfilProvisionService";

if (Platform.OS !== "web") {
  WebBrowser.maybeCompleteAuthSession();
}

export type { DatosRegistro };

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("SIGNOUT_TIMEOUT")), ms),
    ),
  ]);

function extraerParametrosAuth(urlStr: string): Record<string, string> {
  const params: Record<string, string> = {};
  try {
    const parsed = new URL(urlStr);
    parsed.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    if (parsed.hash && parsed.hash.length > 1) {
      const hashParams = new URLSearchParams(parsed.hash.slice(1));
      hashParams.forEach((value, key) => {
        params[key] = value;
      });
    }
  } catch {
    const queryPart = urlStr.split("?")[1]?.split("#")[0] ?? "";
    const hashPart = urlStr.split("#")[1] ?? "";
    for (const part of [queryPart, hashPart]) {
      if (!part) continue;
      new URLSearchParams(part).forEach((value, key) => {
        params[key] = value;
      });
    }
  }
  return params;
}

function obtenerRedirectUrlGoogle(): string {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location?.origin) {
      return `${window.location.origin}/auth/callback`;
    }
    return makeRedirectUri({ path: "auth/callback" });
  }

  return makeRedirectUri({
    scheme: "cotizador3d",
    path: "auth/callback",
  });
}

export const signUpWithEmail = async (
  email: string,
  password: string,
  datos?: DatosRegistro,
): Promise<SignUpResult> => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: mapDatosRegistroToMetadata(datos) },
  });
  if (error) throw error;

  if (data.user && data.user.identities?.length === 0) {
    throw new Error("User already registered");
  }

  if (data.session) {
    await asegurarPerfilCliente();
    return { needsEmailConfirmation: false };
  }

  return { needsEmailConfirmation: true };
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;

  await asegurarPerfilCliente();
  return data;
};

export const loginWithGoogle = async () => {
  try {
    const redirectTo = obtenerRedirectUrlGoogle();

    if (Platform.OS === "web") {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: false,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;

      if (data?.url && typeof window !== "undefined") {
        window.location.assign(data.url);
      }
      return null;
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account",
        },
      },
    });
    if (error) throw error;
    if (!data?.url) return null;

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success" || !result.url) return null;

    const params = extraerParametrosAuth(result.url);
    const errorCode = params.error_code ?? params.error;
    if (errorCode) throw new Error(`Error OAuth: ${errorCode}`);

    const { access_token, refresh_token } = params;
    if (!access_token || !refresh_token) return null;

    const { data: sessionData, error: sessionError } =
      await supabase.auth.setSession({ access_token, refresh_token });
    if (sessionError) throw sessionError;

    await asegurarPerfilCliente();
    return sessionData;
  } catch (err) {
    console.error("Error durante inicio de sesión con Google:", err);
    throw err;
  }
};

export const changePassword = async (passActual: string, passNueva: string) => {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    throw new Error("No hay un usuario autenticado activo.");
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: passActual,
  });
  if (signInError) throw new Error("La contraseña actual es incorrecta.");

  const { error: updateError } = await supabase.auth.updateUser({
    password: passNueva,
  });
  if (updateError) throw updateError;
};

export const deleteAccount = async (userId: string) => {
  const { error: profileError } = await supabase
    .from("profiles")
    .delete()
    .eq("id", userId);
  if (profileError) throw profileError;

  const { error: authError } = await supabase.rpc("delete_user_account");
  if (authError)
    console.warn("Nota sobre eliminación Auth:", authError.message);
};

export const signOut = async () => {
  try {
    const { error } = await withTimeout(
      supabase.auth.signOut({ scope: "local" }),
      5000,
    );
    if (error) throw error;
  } catch (err) {
    console.warn("signOut no completó limpiamente:", err);
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
};
