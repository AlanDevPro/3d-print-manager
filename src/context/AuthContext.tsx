// src/context/AuthContext.tsx
import { usePerfilHibrido } from "@/features/auth/hooks/usePerfilHibrido";
import { RolUsuario } from "@/features/auth/types";
import { Session, User } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase } from "../../supabase/client";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  telefono: string | null;
  avatar_url: string | null;
  rol: RolUsuario;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  initialized: boolean;
  isAuthenticated: boolean;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  profile: null,
  initialized: false,
  isAuthenticated: false,
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionInitializing, setSessionInitializing] = useState(true);

  const user = session?.user ?? null;
  const activeUserId = !sessionInitializing && user?.id ? user.id : undefined;

  const {
    data: rawProfile,
    isLoading: isProfileLoading,
    refetch,
  } = usePerfilHibrido(activeUserId);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        setSessionInitializing(false);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setSessionInitializing(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (!mounted) return;
        setSession(currentSession);
        setSessionInitializing(false);
      },
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const profile: Profile | null = useMemo(() => {
    if (!rawProfile) return null;
    const anyProfile = rawProfile as unknown as Record<string, unknown>;
    const resolvedAvatar =
      typeof anyProfile.avatar_url === "string"
        ? anyProfile.avatar_url
        : typeof anyProfile.avatarUrl === "string"
          ? anyProfile.avatarUrl
          : null;

    return {
      id: rawProfile.id,
      email: rawProfile.email ?? user?.email ?? "",
      full_name: rawProfile.full_name ?? null,
      telefono: rawProfile.telefono ?? null,
      avatar_url: resolvedAvatar,
      rol: (rawProfile.rol as RolUsuario) ?? "cliente",
    };
  }, [rawProfile, user?.email]);

  const initialized =
    !sessionInitializing && !(Boolean(activeUserId) && isProfileLoading);

  const isAuthenticated = initialized && Boolean(session && user);

  const refreshProfile = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      initialized,
      isAuthenticated,
      refreshProfile,
    }),
    [session, user, profile, initialized, isAuthenticated, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe ser utilizado dentro de un AuthProvider");
  }
  return context;
};
