// src/features/auth/hooks/useAccesoUsuario.ts
import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";

import { supabase } from "../../../../supabase/client";
import { obtenerAccesoUsuario } from "../services/accesoService";
import type {
  AccesoState,
  AccesoUsuario,
  EstadoAcceso,
  UsuarioSesion,
} from "../types/acceso.types";

const TIMEOUT_MS = 12_000;

/** Evita que una consulta colgada deje la app en "cargando" para siempre. */
function conTimeout<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            "La verificación tardó demasiado. Revisa tu conexión e inténtalo de nuevo.",
          ),
        ),
      ms,
    );
    promesa.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export function useAccesoUsuario(): AccesoState {
  const [sesionCargada, setSesionCargada] = useState(false);
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [resultado, setResultado] = useState<{
    userId: string;
    acceso: AccesoUsuario;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const aplicarSesion = useCallback((session: Session | null) => {
    const u = session?.user;
    setUsuario((prev) => {
      if (!u) return null;
      if (prev?.id === u.id && prev.email === (u.email ?? null)) return prev;
      const meta = (u.user_metadata ?? {}) as Record<string, any>;
      return {
        id: u.id,
        email: u.email ?? null,
        nombre: meta.full_name ?? meta.name ?? null,
      };
    });
    setSesionCargada(true);
  }, []);

  // 1) Sesión de Supabase y listener con prevención de Deadlock
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => aplicarSesion(data.session))
      .catch(() => aplicarSesion(null));

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setResultado(null);
        setUsuario(null);
        setError(null);
        setSesionCargada(true);
        return;
      }
      // Diferir para no bloquear signOut/signIn y evitar deadlock
      setTimeout(() => {
        aplicarSesion(session);
      }, 0);
    });

    return () => sub.subscription.unsubscribe();
  }, [aplicarSesion]);

  const userId = usuario?.id ?? null;

  // 2) Acceso (perfil + membresías) cada vez que cambia el usuario o se reintenta
  useEffect(() => {
    if (!sesionCargada) return;

    if (!userId) {
      setResultado(null);
      setError(null);
      return;
    }

    let cancelado = false;
    setError(null);

    conTimeout(obtenerAccesoUsuario(userId), TIMEOUT_MS)
      .then((acceso) => {
        if (!cancelado) setResultado({ userId, acceso });
      })
      .catch((e: any) => {
        if (cancelado) return;
        setResultado(null);
        setError(e?.message ?? "No se pudo verificar tu acceso.");
      });

    return () => {
      cancelado = true;
    };
  }, [sesionCargada, userId, intento]);

  const refrescar = useCallback(() => {
    setError(null);
    setIntento((n) => n + 1);
  }, []);

  const acceso =
    resultado && resultado.userId === userId ? resultado.acceso : null;

  let estado: EstadoAcceso;
  if (!sesionCargada) estado = "cargando";
  else if (!userId) estado = "sin_sesion";
  else if (error) estado = "error";
  else if (!acceso) estado = "cargando";
  else estado = "permitido";

  return {
    estado,
    acceso,
    usuario,
    error,
    verificando: estado === "cargando" && !!userId,
    refrescar,
  };
}
