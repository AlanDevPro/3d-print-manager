import { useEffect, useState } from "react";
import { supabase } from "../../../../supabase/client";

/** null = verificando, true/false = resultado. Úsalo en el guard de app/(admin)/_layout.tsx */
export function useEsAdmin(): boolean | null {
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    let activo = true;

    const verificarRol = async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!activo) return;

        if (sessionError || !session?.user) {
          setEsAdmin(false);
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("rol_plataforma")
          .eq("id", session.user.id)
          .maybeSingle();

        if (!activo) return;

        if (error) {
          setEsAdmin(false);
          return;
        }

        setEsAdmin(data?.rol_plataforma === "admin");
      } catch {
        if (activo) setEsAdmin(false);
      }
    };

    void verificarRol();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      if (!activo) return;
      setEsAdmin(null);
      void verificarRol();
    });

    return () => {
      activo = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  return esAdmin;
}
