// src/features/pedidos/services/pedidosService.ts

import { AppState } from "react-native";
import { supabase } from "../../../../supabase/client";
import {
  EstadoPedido,
  MetodoPago,
  OcupanteImpresoraRow,
  PedidoRow,
  RegistrarPagoInput,
  TipoPago,
} from "../types";

const BUCKET_COMPROBANTES = "empresa-assets";

/**
 * Columna de cotizacion_items que guarda el nombre de la pieza.
 * Si en tu tabla se llama distinto, usa un alias de PostgREST:
 *    "nombre:descripcion"   o   "nombre:pieza"
 * El resto de la app siempre lee `nombre`.
 */
const CAMPO_NOMBRE_ITEM = "nombre_pieza";

export interface ResultadoEliminacionComprobante {
  intentoEliminacion: boolean;
  eliminadoDeStorage: boolean;
  eliminadoDeBD: boolean;
  rutaStorage: string | null;
  errorStorage?: string;
  errorBD?: string;
}

export interface ResultadoVerificacionPago {
  comprobante: ResultadoEliminacionComprobante;
}

export function metodoRequiereComprobante(
  metodo?: MetodoPago | string | null,
): boolean {
  if (!metodo) return false;
  const m = metodo.toLowerCase();
  return m.includes("qr") || m.includes("transferencia");
}

export const SELECT_PEDIDO_IMPRESION = `
  fecha_inicio_impresion, fecha_estimada_listo, horas_impresion_estimadas,
  cotizaciones (
    id,
    imagen_referencia_url,
    cotizacion_items (
      id, ${CAMPO_NOMBRE_ITEM}, peso_gramos, tiempo_impresion_horas, cantidad,
      imagen_url, created_at,
      impresoras ( id, modelo, marca, estado ),
      filamentos ( id, material, color )
    )
  ),
  pedido_impresion_intentos (
    id, cotizacion_item_id, gramos_planificados, horas_planificadas,
    gramos_reales, horas_reales, resultado, iniciado_at, finalizado_at,
    created_at,
    impresoras ( id, modelo, marca, estado ),
    filamentos ( id, material, color )
  )
`;

export const SELECT_PEDIDO_COMPLETO = `
  id, empresa_id, creado_por, cotizacion_id, cliente_id, producto_id, codigo_pedido,
  pieza_descripcion, estado, fecha_entrega,
  pago_total, pago_anticipo_pct, pago_monto_cobrado, pago_estado,
  envio_tipo, envio_costo, envio_tracking, envio_direccion, envio_ubicacion_url,
  foto_final_url, created_at, updated_at,
  clientes ( id, nombre, telefono, direccion, notas ),
  pedido_checklist_items ( id, pedido_id, label, hecho, orden ),
  pedido_eventos ( id, pedido_id, texto, created_at ),
  pedido_pagos ( id, pedido_id, monto, metodo, tipo, comprobante_url, verificado, created_at ),
  ${SELECT_PEDIDO_IMPRESION}
`;

export async function fetchPedidos(empresaId: string): Promise<PedidoRow[]> {
  if (!empresaId) return [];

  const { data, error } = await supabase
    .from("pedidos")
    .select(SELECT_PEDIDO_COMPLETO)
    .eq("empresa_id", empresaId)
    .order("created_at", { ascending: false })
    .order("created_at", {
      foreignTable: "pedido_impresion_intentos",
      ascending: false,
    });

  if (error) throw error;

  const rows = (data ?? []) as unknown as PedidoRow[];
  return attachClienteRecurrente(rows);
}

/**
 * Busca un pedido individual por ID, con la misma forma (PedidoRow) y el
 * mismo orden de intentos de impresión que `fetchPedidos`.
 * Útil para deep links, notificaciones push y la ruta dinámica pedidos/[id].
 */
export async function fetchPedidoPorId(id: string): Promise<PedidoRow | null> {
  if (!id) return null;

  const { data, error } = await supabase
    .from("pedidos")
    .select(SELECT_PEDIDO_COMPLETO)
    .eq("id", id)
    .order("created_at", {
      foreignTable: "pedido_impresion_intentos",
      ascending: false,
    })
    .maybeSingle();

  if (error) {
    console.warn("Error al buscar pedido por ID:", error.message);
    throw error;
  }

  if (!data) return null;

  const rowsConCliente = await attachClienteRecurrente([
    data as unknown as PedidoRow,
  ]);
  return rowsConCliente[0] ?? null;
}

async function attachClienteRecurrente(
  rows: PedidoRow[],
): Promise<PedidoRow[]> {
  const clienteIds = Array.from(new Set(rows.map((r) => r.cliente_id)));
  if (clienteIds.length === 0) return rows;

  try {
    const { data, error } = await supabase
      .from("vista_clientes_stats")
      .select("cliente_id")
      .in("cliente_id", clienteIds);

    if (error) {
      console.warn("No se pudo obtener cliente_recurrente:", error.message);
      return rows;
    }

    const recurrentesPorCliente = new Map<string, boolean>(
      (data ?? []).map((r: any) => [r.cliente_id, Boolean(r.recurrente)]),
    );

    return rows.map((row) => ({
      ...row,
      cliente_recurrente: recurrentesPorCliente.get(row.cliente_id) ?? false,
    }));
  } catch (e) {
    console.warn("Excepción al consultar vista_clientes_stats:", e);
    return rows;
  }
}

export async function fetchImpresionInfo(pedidoId: string) {
  const { data, error } = await supabase
    .from("pedidos")
    .select(SELECT_PEDIDO_IMPRESION)
    .eq("id", pedidoId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Devuelve el trabajo (pieza de este u otro pedido) que está imprimiendo
 * ahora mismo en una impresora concreta.
 */
export async function fetchOcupanteImpresora(
  impresoraId: string,
): Promise<OcupanteImpresoraRow | null> {
  if (!impresoraId) return null;

  const { data, error } = await supabase
    .from("pedido_impresion_intentos")
    .select(
      `
      id, pedido_id, cotizacion_item_id, gramos_planificados,
      horas_planificadas, iniciado_at,
      impresoras ( id, modelo, marca, estado ),
      filamentos ( id, material, color ),
      cotizacion_items ( id, ${CAMPO_NOMBRE_ITEM} ),
      pedidos ( id, codigo_pedido, pieza_descripcion )
    `,
    )
    .eq("impresora_id", impresoraId)
    .eq("resultado", "en_progreso")
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as OcupanteImpresoraRow;
}

/**
 * Datos de contacto/pago de la empresa. Las dos consultas son independientes,
 * así que se lanzan en paralelo. Con maybeSingle(), una empresa sin fila en
 * configuracion_empresa devuelve null en lugar de lanzar error.
 */
export async function fetchEmpresaContacto(empresaId: string) {
  const [empresaRes, configRes] = await Promise.all([
    supabase
      .from("empresas")
      .select("ubicacion_url")
      .eq("id", empresaId)
      .maybeSingle(),
    supabase
      .from("configuracion_empresa")
      .select("qr_pago_url")
      .eq("empresa_id", empresaId)
      .maybeSingle(),
  ]);

  if (empresaRes.error) throw empresaRes.error;
  if (configRes.error) throw configRes.error;

  return {
    ubicacionUrl: empresaRes.data?.ubicacion_url ?? null,
    qrPagoUrl: configRes.data?.qr_pago_url ?? null,
  };
}

// ─────────────────────────────────────────────
// Impresión por pieza
// ─────────────────────────────────────────────

export async function iniciarImpresionPieza(pedidoId: string, itemId: string) {
  const { error } = await supabase.rpc("iniciar_impresion_pieza", {
    p_pedido_id: pedidoId,
    p_item_id: itemId,
  });

  if (error)
    throw new Error(`No se pudo iniciar la impresión: ${error.message}`);
}

export async function fallarImpresionPieza(
  pedidoId: string,
  itemId: string,
  gramosReales: number,
  horasReales: number,
) {
  const { error } = await supabase.rpc("fallar_impresion_pieza", {
    p_pedido_id: pedidoId,
    p_item_id: itemId,
    p_gramos_reales: gramosReales,
    p_horas_reales: horasReales,
  });

  if (error)
    throw new Error(
      `No se pudo registrar el fallo de impresión: ${error.message}`,
    );
}

export async function confirmarEntregaPedido(
  pedidoId: string,
  metodo: MetodoPago,
) {
  const { error } = await supabase.rpc("confirmar_entrega_pedido", {
    p_pedido_id: pedidoId,
    p_metodo: metodo,
  });

  if (error)
    throw new Error(`No se pudo confirmar la entrega: ${error.message}`);
}

export async function actualizarEstadoPedido(
  pedidoId: string,
  nuevoEstado: EstadoPedido,
): Promise<void> {
  const { error } = await supabase
    .from("pedidos")
    .update({ estado: nuevoEstado })
    .eq("id", pedidoId);

  if (error) throw error;
}

export async function registrarPagoPedido(
  input: RegistrarPagoInput,
): Promise<void> {
  if (
    typeof input.monto !== "number" ||
    isNaN(input.monto) ||
    input.monto <= 0
  ) {
    throw new Error(
      `El monto a registrar debe ser un número positivo mayor a 0. Recibido: ${input.monto}`,
    );
  }

  const { error } = await supabase.from("pedido_pagos").insert({
    pedido_id: input.pedidoId,
    monto: input.monto,
    metodo: input.metodo,
    tipo: input.tipo,
    comprobante_url: input.comprobanteUrl ?? null,
    verificado: false,
  });

  if (error) throw error;
}

export async function marcarPedidoComoPagado(
  pedidoId: string,
  saldoPendiente: number,
  metodo: MetodoPago,
): Promise<ResultadoVerificacionPago | void> {
  if (saldoPendiente <= 0) return;

  const tipo: TipoPago = "pago_final";
  await registrarPagoPedido({ pedidoId, monto: saldoPendiente, metodo, tipo });
  return await verificarPagoPedido(pedidoId, metodo);
}

function extraerRutaStorage(url: string): string | null {
  const marcador = `/${BUCKET_COMPROBANTES}/`;
  const idx = url.indexOf(marcador);
  if (idx === -1) return null;
  return url.slice(idx + marcador.length).split("?")[0];
}

export async function eliminarComprobantePago(
  pedidoId: string,
  comprobanteUrl: string | null | undefined,
): Promise<ResultadoEliminacionComprobante> {
  if (!comprobanteUrl) {
    return {
      intentoEliminacion: false,
      eliminadoDeStorage: false,
      eliminadoDeBD: false,
      rutaStorage: null,
    };
  }

  const resultado: ResultadoEliminacionComprobante = {
    intentoEliminacion: true,
    eliminadoDeStorage: false,
    eliminadoDeBD: false,
    rutaStorage: extraerRutaStorage(comprobanteUrl),
  };

  if (resultado.rutaStorage) {
    const { error: errorStorage } = await supabase.storage
      .from(BUCKET_COMPROBANTES)
      .remove([resultado.rutaStorage]);

    if (!errorStorage) resultado.eliminadoDeStorage = true;
    else resultado.errorStorage = errorStorage.message;
  }

  const { error: errorDb, data: filasActualizadas } = await supabase
    .from("pedido_pagos")
    .update({ comprobante_url: null })
    .eq("pedido_id", pedidoId)
    .eq("comprobante_url", comprobanteUrl)
    .select("id");

  if (errorDb) {
    resultado.errorBD = errorDb.message;
  } else if (filasActualizadas && filasActualizadas.length > 0) {
    resultado.eliminadoDeBD = true;
  }

  return resultado;
}

export async function verificarPagoPedido(
  pedidoId: string,
  metodo?: MetodoPago | string | null,
  comprobanteUrl?: string | null,
  montoPersonalizado?: number,
): Promise<ResultadoVerificacionPago> {
  if (!pedidoId) throw new Error("El ID del pedido es requerido.");

  const { error } = await supabase.rpc("verificar_pago_pedido", {
    p_pedido_id: pedidoId,
    p_monto_personalizado: montoPersonalizado ?? null,
  });

  if (error) throw new Error(`Error al verificar el pago: ${error.message}`);
  const comprobante = await eliminarComprobantePago(pedidoId, comprobanteUrl);
  return { comprobante };
}

export async function toggleChecklistItem(
  itemId: string,
  hechoActual: boolean,
): Promise<void> {
  const { error } = await supabase
    .from("pedido_checklist_items")
    .update({ hecho: !hechoActual })
    .eq("id", itemId);

  if (error) throw error;
}

export async function registrarEventoPedido(
  pedidoId: string,
  texto: string,
): Promise<void> {
  const { error } = await supabase
    .from("pedido_eventos")
    .insert({ pedido_id: pedidoId, texto });

  if (error) throw error;
}

/**
 * Suscripción realtime a los cambios de pedidos de una empresa.
 *
 * `canal` identifica de forma única la suscripción. Lista y detalle deben usar
 * valores distintos (p. ej. "lista" y `detalle-${id}`); si comparten nombre,
 * cerrar uno cierra el otro.
 */
export function suscribirCambiosPedidos(
  empresaId: string,
  onChange: () => void,
  canal: string = "lista",
) {
  if (!empresaId) return () => {};

  const filtroEmpresa = `empresa_id=eq.${empresaId}`;
  let channel: ReturnType<typeof supabase.channel> | null = null;

  const crearCanal = () => {
    if (channel) supabase.removeChannel(channel);

    channel = supabase
      .channel(`pedidos-realtime-${canal}-${empresaId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pedidos",
          filter: filtroEmpresa,
        },
        onChange,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pedido_pagos",
          filter: filtroEmpresa,
        },
        onChange,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pedido_checklist_items",
          filter: filtroEmpresa,
        },
        onChange,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pedido_eventos",
          filter: filtroEmpresa,
        },
        onChange,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pedido_impresion_intentos" },
        onChange,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "impresoras",
          filter: filtroEmpresa,
        },
        onChange,
      )
      .subscribe();
  };

  crearCanal();

  const appStateSubscription = AppState.addEventListener(
    "change",
    (nextAppState) => {
      if (nextAppState === "active") {
        crearCanal();
        onChange();
      } else if (nextAppState === "background" || nextAppState === "inactive") {
        if (channel) {
          supabase.removeChannel(channel);
          channel = null;
        }
      }
    },
  );

  return () => {
    appStateSubscription.remove();
    if (channel) supabase.removeChannel(channel);
  };
}
