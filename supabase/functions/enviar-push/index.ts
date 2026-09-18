//src/services/supabase/functions/enviar-push/index.ts
import { serve } from "https://deno.land/std@0.203.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

serve(async (req) => {
  const payload = await req.json();
  // payload.record es la fila insertada en `notificaciones`
  const notificacion = payload.record;

  const { data: tokens, error } = await supabaseAdmin
    .from("push_tokens")
    .select("expo_push_token")
    .eq("empresa_id", notificacion.empresa_id);

  if (error || !tokens?.length) {
    return new Response(JSON.stringify({ ok: false, error }), { status: 200 });
  }

  const mensajes = tokens.map((t) => ({
    to: t.expo_push_token,
    sound: "default",
    title: notificacion.titulo,
    body: notificacion.cuerpo,
    data: { tipo: notificacion.tipo, pedidoId: notificacion.pedido_id },
    priority: "high",
    channelId: "default",
  }));

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
    },
    body: JSON.stringify(mensajes),
  });

  return new Response(JSON.stringify({ ok: true, enviados: mensajes.length }), {
    status: 200,
  });
});
