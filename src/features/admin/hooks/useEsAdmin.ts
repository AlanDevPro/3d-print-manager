// src/features/admin/hooks/useEsAdmin.ts
import { useEffect, useState } from "react";
import { supabase } from "../../../../supabase/client";

/** null = verificando, true/false = resultado. Úsalo en el guard de app/(admin)/_layout.tsx */
export function useEsAdmin(): boolean | null {
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return activo && setEsAdmin(false);
      const { data } = await supabase.from("profiles").select("rol_plataforma").eq("id", auth.user.id).maybeSingle();
      if (activo) setEsAdmin(data?.rol_plataforma === "admin");
    })();
    return () => { activo = false; };
  }, []);

  return esAdmin;
}
