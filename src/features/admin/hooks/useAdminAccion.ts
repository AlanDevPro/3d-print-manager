// src/features/admin/hooks/useAdminAccion.ts
import { useCallback, useState } from "react";
import { Alert } from "react-native";

/** Extrae el mensaje de error real sin importar el formato en que venga de Supabase o JS */
function extraerMensajeError(e: any): string {
  if (!e) return "Error desconocido (objeto nulo)";
  if (typeof e === "string") return e;
  if (e instanceof Error) return e.message;
  if (typeof e.message === "string") return e.message;
  if (typeof e.error_description === "string") return e.error_description;
  if (typeof e.details === "string") return e.details;
  if (typeof e.hint === "string") return e.hint;
  
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

export function useAdminAccion(onDone?: () => void | Promise<void>) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const ejecutar = useCallback(
    async (id: string, fn: () => Promise<void>): Promise<boolean> => {
      setBusyId(id);
      try {
        await fn();
        await onDone?.();
        return true;
      } catch (e: any) {
        const mensajeDetallado = extraerMensajeError(e);

        // 🚨 IMPRESIÓN FORZADA EN CONSOLA DE METRO (ANDROID/IOS)
        console.log("==================================================");
        console.log("🚨 [ADMIN ACCION ERROR CAPTURADO]");
        console.log("ID Acción:", id);
        console.log("Mensaje:", mensajeDetallado);
        console.log("Código PG:", e?.code ?? "N/A");
        console.log("Stack de JS:", e?.stack ?? "N/A");
        console.log("Objeto crudo:", e);
        console.log("==================================================");

        Alert.alert(
          "No se pudo completar la acción",
          mensajeDetallado || "Error inesperado en la operación"
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [onDone]
  );

  return { busyId, ejecutar };
}