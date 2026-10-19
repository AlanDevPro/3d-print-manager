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

/** Solo notificaciones creadas desde `desdeISO` (inicio del día de hoy). */
export async function fetchNotificacionesDeHoy(
  empresaId: string,
  desdeISO: string,
  limit = 100,
): Promise<Notificacion[]> {
  const { data, error } = await supabase
    .from("notificaciones")
    .select("*")
    .eq("empresa_id", empresaId)
    .gte("created_at", desdeISO)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data as NotificacionRow[]).map(mapRow);
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
  const { data, error } = await supabase
    .from("notificaciones")
    .update({ leida: true })
    .eq("id", id)
    .select("id");

  if (error) throw error;
  // Con RLS, un UPDATE bloqueado no da error: simplemente afecta 0 filas
  if (!data || data.length === 0) {
    throw new Error(
      "No se actualizó ninguna fila (revisa la política RLS de UPDATE)",
    );
  }
}

export async function marcarTodasLeidas(empresaId: string): Promise<void> {
  const { error } = await supabase
    .from("notificaciones")
    .update({ leida: true })
    .eq("empresa_id", empresaId)
    .eq("leida", false);
  if (error) throw error;
}

export async function eliminarNotificacion(id: string): Promise<void> {
  const { data, error } = await supabase
    .from("notificaciones")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error(
      "No se eliminó ninguna fila (revisa la política RLS de DELETE)",
    );
  }
}

export async function eliminarTodasNotificaciones(
  empresaId: string,
): Promise<void> {
  const { error } = await supabase
    .from("notificaciones")
    .delete()
    .eq("empresa_id", empresaId);
  if (error) throw error;
}

export function suscribirNotificaciones(
  empresaId: string,
  onNueva: (n: Notificacion) => void,
) {
  // 🛡️ Solución profesional: Generar un ID de canal único por instancia
  // para evitar que múltiples componentes colisionen en el registro de Supabase.
  const uniqueChannelId = `notificaciones-realtime-${empresaId}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  const channel = supabase
    .channel(uniqueChannelId)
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
