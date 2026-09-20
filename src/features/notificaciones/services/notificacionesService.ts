//src/feature/notificaciones/services/notificacionesService.ts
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

export async function fetchNotificaciones(
  empresaId: string,
  limit = 30,
): Promise<Notificacion[]> {
  const { data, error } = await supabase
    .from("notificaciones")
    .select("*")
    .eq("empresa_id", empresaId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data as NotificacionRow[]).map(mapRow);
}

export async function marcarNotificacionLeida(id: string): Promise<void> {
  const { error } = await supabase
    .from("notificaciones")
    .update({ leida: true })
    .eq("id", id);

  if (error) throw error;
}

export async function marcarTodasLeidas(empresaId: string): Promise<void> {
  const { error } = await supabase
    .from("notificaciones")
    .update({ leida: true })
    .eq("empresa_id", empresaId)
    .eq("leida", false);

  if (error) throw error;
}

export function suscribirNotificaciones(
  empresaId: string,
  onNueva: (n: Notificacion) => void,
) {
  const channel = supabase
    .channel(`notificaciones-realtime-${empresaId}`)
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
