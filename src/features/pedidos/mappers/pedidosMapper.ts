//src/features/pedidos/mappers/pedidosMapper.ts
import {
  CotizacionItemRow,
  EstadoPieza,
  ImpresionInfo,
  IntentoImpresion,
  Pedido,
  PedidoImpresionIntentoRow,
  PedidoRow,
  PiezaImpresion,
  ResultadoIntento,
} from "../types";
import { formatCodigoPedido, formatFechaEntrega } from "../utils/formato";

// ─────────────────────────────────────────────
// Helpers de impresión por pieza
// ─────────────────────────────────────────────

function marcaDeTiempo(i: PedidoImpresionIntentoRow): number {
  return new Date(i.created_at ?? i.iniciado_at ?? 0).getTime();
}

function mapIntento(row: PedidoImpresionIntentoRow): IntentoImpresion {
  return {
    id: row.id,
    itemId: row.cotizacion_item_id ?? null,
    gramosPlanificados: Number(row.gramos_planificados) || 0,
    horasPlanificadas: Number(row.horas_planificadas) || 0,
    gramosReales: row.gramos_reales != null ? Number(row.gramos_reales) : null,
    horasReales: row.horas_reales != null ? Number(row.horas_reales) : null,
    resultado: row.resultado as ResultadoIntento,
    iniciadoAt: row.iniciado_at ?? null,
    finalizadoAt: row.finalizado_at,
  };
}

/** En progreso manda; si no, el intento más reciente de esa pieza. */
function elegirIntentoDePieza(
  intentos: PedidoImpresionIntentoRow[],
): PedidoImpresionIntentoRow | null {
  if (intentos.length === 0) return null;

  const enProgreso = intentos.find((i) => i.resultado === "en_progreso");
  if (enProgreso) return enProgreso;

  return [...intentos].sort((a, b) => marcaDeTiempo(b) - marcaDeTiempo(a))[0];
}

function ordenarItems(items: CotizacionItemRow[]): CotizacionItemRow[] {
  return [...items].sort(
    (a, b) =>
      new Date(a.created_at ?? 0).getTime() -
      new Date(b.created_at ?? 0).getTime(),
  );
}

function obtenerNombreItem(item: CotizacionItemRow, index: number): string {
  const raw = item as unknown as Record<string, unknown>;
  const candidato =
    typeof raw.nombre_pieza === "string"
      ? raw.nombre_pieza
      : typeof raw.nombre === "string"
        ? raw.nombre
        : "";
  return candidato.trim() || `Pieza ${index + 1}`;
}

function construirPiezas(row: PedidoRow): PiezaImpresion[] {
  const items = ordenarItems(row.cotizaciones?.cotizacion_items ?? []);
  const intentos = row.pedido_impresion_intentos ?? [];
  const pedidoTerminado = row.estado === "listo" || row.estado === "entregado";

  return items.map((item, index) => {
    // Intentos de esta pieza. Los intentos antiguos sin pieza solo se
    // atribuyen si el pedido tiene una única pieza.
    const propios = intentos.filter(
      (i) =>
        i.cotizacion_item_id === item.id ||
        (!i.cotizacion_item_id && items.length === 1),
    );

    const relevante = elegirIntentoDePieza(propios);
    const intentoActual = relevante ? mapIntento(relevante) : null;

    let estado: EstadoPieza = "pendiente";
    if (relevante?.resultado === "en_progreso") estado = "imprimiendo";
    else if (relevante?.resultado === "completado") estado = "lista";
    else if (relevante?.resultado === "fallido") estado = "fallida";

    // Pedidos ya terminados (incluye los anteriores a este esquema)
    if (pedidoTerminado && estado !== "imprimiendo") estado = "lista";

    const impresoraRef = relevante?.impresoras ?? item.impresoras ?? null;
    const filamentoRef = relevante?.filamentos ?? item.filamentos ?? null;

    const impresoraNombre = impresoraRef
      ? [impresoraRef.marca, impresoraRef.modelo]
          .filter(Boolean)
          .join(" ")
          .trim() || null
      : null;

    return {
      itemId: item.id,
      nombre: obtenerNombreItem(item, index),
      unidades: Number(item.cantidad) || 1,
      // peso_gramos / tiempo_impresion_horas YA son el total del lote
      gramosTotales:
        intentoActual?.gramosPlanificados || Number(item.peso_gramos) || 0,
      horasTotales:
        intentoActual?.horasPlanificadas ||
        Number(item.tiempo_impresion_horas) ||
        0,
      impresoraId: impresoraRef?.id ?? null,
      impresoraNombre,
      impresoraEstado: impresoraRef?.estado ?? null,
      filamentoMaterial: filamentoRef?.material ?? null,
      filamentoColor: filamentoRef?.color ?? null,
      estado,
      intentoActual,
      iniciadoAt: relevante?.iniciado_at ?? null,
    };
  });
}

function extraerImagenesCotizacion(row: PedidoRow): string[] {
  const items = row.cotizaciones?.cotizacion_items ?? [];
  const urls = items
    .map((item) => item.imagen_url)
    .filter((url): url is string => Boolean(url));
  return Array.from(new Set(urls));
}

// ─────────────────────────────────────────────
// Mapper principal
// ─────────────────────────────────────────────

export function mapPedidoFromDb(row: PedidoRow): Pedido {
  const pagos = row.pedido_pagos ?? [];
  const pagosOrdenados = [...pagos].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  const ultimoPago = pagosOrdenados.length > 0 ? pagosOrdenados[0] : null;

  const totalPagadoCalculado = pagos.reduce(
    (acc, pago) => acc + Number(pago.monto ?? 0),
    0,
  );

  const montoCobradoFinal =
    Number(row.pago_monto_cobrado) > 0
      ? Number(row.pago_monto_cobrado)
      : totalPagadoCalculado;

  // ── Impresión por pieza ──
  const piezas = construirPiezas(row);

  const piezaRef =
    piezas.find((p) => p.estado === "imprimiendo") ??
    piezas.find((p) => p.estado !== "lista") ??
    piezas[0] ??
    null;

  const unidadesPieza = piezas.reduce((acc, p) => acc + p.unidades, 0) || 1;
  const gramosTotales = piezas.reduce((acc, p) => acc + p.gramosTotales, 0);
  const horasTotales = piezas.reduce((acc, p) => acc + p.horasTotales, 0);

  const impresion: ImpresionInfo = {
    impresoraId: piezaRef?.impresoraId ?? null,
    impresoraNombre: piezaRef?.impresoraNombre ?? null,
    impresoraEstado: piezaRef?.impresoraEstado ?? null,
    filamentoMaterial: piezaRef?.filamentoMaterial ?? null,
    filamentoColor: piezaRef?.filamentoColor ?? null,
    unidadesPieza,
    gramosImpresion: gramosTotales,
    tiempoImpresionHoras: horasTotales || row.horas_impresion_estimadas || 0,
    fechaInicioImpresion: row.fecha_inicio_impresion ?? null,
    fechaEstimadaListo: row.fecha_estimada_listo ?? null,
    intentoActual: piezaRef?.intentoActual ?? null,
    piezas,
  };

  return {
    id: row.id,
    codigo: formatCodigoPedido(row.codigo_pedido),
    cotizacionId: row.cotizacion_id,
    cliente: {
      id: row.clientes?.id ?? row.cliente_id,
      nombre: row.clientes?.nombre ?? "Cliente sin nombre",
      telefono: row.clientes?.telefono ?? "",
      direccion: row.clientes?.direccion ?? "",
      notas: row.clientes?.notas ?? "",
      recurrente: row.cliente_recurrente ?? false,
    },
    pieza: row.pieza_descripcion,
    estado: row.estado,
    fechaEntregaTexto: formatFechaEntrega(row.fecha_entrega),
    fechaEntregaISO: row.fecha_entrega ?? "",

    fechaInicioImpresion: row.fecha_inicio_impresion,
    fechaEstimadaListo: row.fecha_estimada_listo,
    horasImpresionEstimadas: row.horas_impresion_estimadas,

    impresion,

    pago: {
      estado: row.pago_estado,
      metodo: ultimoPago?.metodo ?? null,
      tipo: ultimoPago?.tipo ?? null,
      anticipoPorcentaje: Number(row.pago_anticipo_pct ?? 0),
      total: Number(row.pago_total ?? 0),
      montoCobrado: montoCobradoFinal,
      comprobanteUrl: ultimoPago?.comprobante_url ?? null,
      verificado: ultimoPago?.verificado ?? false,
    },
    envio: {
      tipo: row.envio_tipo,
      costo: Number(row.envio_costo ?? 0),
      tracking: row.envio_tracking ?? "",
      envioDireccion: row.envio_direccion ?? "",
      ubicacionUrl: row.envio_ubicacion_url,
      checklist: (row.pedido_checklist_items ?? []).map((item) => ({
        id: item.id,
        label: item.label,
        hecho: item.hecho,
      })),
    },
    fotoFinalUrl: row.foto_final_url,
    fotoCotizacionUrl: row.cotizaciones?.imagen_referencia_url ?? null,
    imagenesCotizacion: extraerImagenesCotizacion(row),
    historial: (row.pedido_eventos ?? []).map((e) => ({
      id: e.id,
      fecha: e.created_at,
      texto: e.texto,
    })),
  };
}

export function mapPedidosFromDb(rows: PedidoRow[]): Pedido[] {
  return rows.map(mapPedidoFromDb);
}
