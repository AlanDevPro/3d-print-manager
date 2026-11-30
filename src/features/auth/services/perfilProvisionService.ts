// src/features/auth/services/perfilProvisionService.ts
import { supabase } from "../../../../supabase/client";

/**
 * Red de seguridad idempotente: garantiza que exista public.profiles para el usuario.
 * El trigger de auth.users ya lo hace en el alta; esto cubre usuarios antiguos o fallos.
 */
export const asegurarPerfilCliente = async (): Promise<void> => {
  const { error } = await supabase.rpc("asegurar_perfil_cliente");
  if (error) {
    console.warn("No se pudo asegurar el perfil del usuario:", error.message);
  }
};