// supabase/functions/enviar-push/index.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const notificacion = payload.record;

    if (!notificacion || !notificacion.empresa_id) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "Payload inválido o sin empresa_id",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // 1. Obtener los tokens de la empresa
    const { data: tokens, error } = await supabaseAdmin
      .from("push_tokens")
      .select("expo_push_token")
      .eq("empresa_id", notificacion.empresa_id);

    if (error || !tokens?.length) {
      return new Response(
        JSON.stringify({
          ok: true,
          message: "No hay tokens registrados para esta empresa.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    // 2. Construir la lista de mensajes
    const mensajes = tokens.map((t) => ({
      to: t.expo_push_token,
      sound: "default",
      title: notificacion.titulo,
      body: notificacion.cuerpo,
      data: { tipo: notificacion.tipo, pedidoId: notificacion.pedido_id },
      priority: "high",
      channelId: "default",
    }));

    // 3. Enviar en lotes (chunks) de máximo 100 elementos por restricción de Expo
    const CHUNK_SIZE = 100;
    let enviadosTotales = 0;

    for (let i = 0; i < mensajes.length; i += CHUNK_SIZE) {
      const chunk = mensajes.slice(i, i + CHUNK_SIZE);

      const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
        },
        body: JSON.stringify(chunk),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `Error al enviar lote a Expo: ${response.status}`,
          errorText,
        );
      } else {
        enviadosTotales += chunk.length;
      }
    }

    return new Response(
      JSON.stringify({ ok: true, enviados: enviadosTotales }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Excepción en Edge Function:", err.message);
    return new Response(JSON.stringify({ ok: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
