// src/features/finanzas/services/finanzasService.ts

import { supabase } from "../../../../supabase/client";
import { MESES_SERIE } from "../constantes";
import { Periodo, RangoFechas } from "../types";
import { inicioDiaLocal, sumarDias } from "../utils/fechasRango";
import { aISO } from "../utils/finanzasFormato";

/**
 * true  -> la columna `fecha` de ingresos/egresos es timestamptz.
 * false -> es de tipo `date`.
 */
const FECHA_ES_TIMESTAMP = false;

function exigirEmpresaId(empresaId: string, operacion: string): string {
  const limpio = empresaId?.trim();
  if (!limpio) {
    throw new Error(`Falta empresaId para ${operacion}`);
  }
  return limpio;
}

/** Intervalo semiabierto [inicio, fin): incluye TODO el día `hasta`. */
function limitesFecha(desde: string, hasta: string) {
  const hastaExclusivo = sumarDias(hasta, 1);
  return FECHA_ES_TIMESTAMP
    ? { inicio: inicioDiaLocal(desde), fin: inicioDiaLocal(hastaExclusivo) }
    : { inicio: desde, fin: hastaExclusivo };
}

// ---------------------------------------------------------------------------
// Rangos de fechas (`hasta` es INCLUSIVO)
// ---------------------------------------------------------------------------
export function obtenerRangoPeriodo(periodo: Periodo): RangoFechas {
  const hoy = new Date();
  let desde: Date;

  switch (periodo) {
    case "semana": {
      const offset = hoy.getDay() === 0 ? 6 : hoy.getDay() - 1;
      desde = new Date(
        hoy.getFullYear(),
        hoy.getMonth(),
        hoy.getDate() - offset,
      );
      break;
    }
    case "anio":
      desde = new Date(hoy.getFullYear(), 0, 1);
      break;
    case "mes":
    default:
      desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      break;
  }

  return { desde: aISO(desde), hasta: aISO(hoy) };
}

export function obtenerRangoSerie(meses = MESES_SERIE): RangoFechas {
  const hoy = new Date();
  const desde = new Date(hoy.getFullYear(), hoy.getMonth() - (meses - 1), 1);
  return { desde: aISO(desde), hasta: aISO(hoy) };
}

export function primerDiaMesActual(): string {
  const hoy = new Date();
  return aISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
}

// ---------------------------------------------------------------------------
// Movimientos
// ---------------------------------------------------------------------------
export async function obtenerIngresos(
  empresaId: string,
  desde: string,
  hasta: string,
) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener ingresos");
  const { inicio, fin } = limitesFecha(desde, hasta);

  const { data, error } = await supabase
    .from("ingresos")
    .select(
      "id, concepto, monto, metodo, fecha, created_at, producto_id, clientes(nombre), catalogo_productos(nombre, categoria)",
    )
    .eq("empresa_id", idEmpresa)
    .gte("fecha", inicio)
    .lt("fecha", fin)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((item: any) => ({
    ...item,
    metodo: item.metodo ? String(item.metodo).trim().toLowerCase() : "efectivo",
  }));
}

export async function obtenerEgresos(
  empresaId: string,
  desde: string,
  hasta: string,
) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener egresos");
  const { inicio, fin } = limitesFecha(desde, hasta);

  const { data, error } = await supabase
    .from("egresos")
    .select("id, concepto, categoria, monto, metodo, fecha, created_at")
    .eq("empresa_id", idEmpresa)
    .gte("fecha", inicio)
    .lt("fecha", fin)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((item: any) => ({
    ...item,
    metodo: item.metodo ? String(item.metodo).trim().toLowerCase() : "efectivo",
  }));
}

/** Saldo por cobrar: pedidos que aún no están pagados por completo. */
export async function obtenerCobrosPendientes(empresaId: string) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener cobros pendientes");

  const { data, error } = await supabase
    .from("pedidos")
    .select("pago_total, pago_monto_cobrado")
    .eq("empresa_id", idEmpresa)
    .neq("pago_estado", "pagado");

  if (error) throw error;

  return (data ?? []).reduce((acc, p: any) => {
    const saldo = Number(p.pago_total ?? 0) - Number(p.pago_monto_cobrado ?? 0);
    return acc + Math.max(saldo, 0);
  }, 0);
}

// ---------------------------------------------------------------------------
// Producción real
// ---------------------------------------------------------------------------
export async function obtenerIntentosImpresion(
  empresaId: string,
  desde: string,
  hasta: string,
) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener intentos de impresión");
  const inicio = inicioDiaLocal(desde);
  const fin = inicioDiaLocal(sumarDias(hasta, 1));

  const { data, error } = await supabase
    .from("pedido_impresion_intentos")
    .select(
      "id, gramos_planificados, gramos_reales, horas_planificadas, horas_reales, resultado, iniciado_at, finalizado_at, created_at",
    )
    .eq("empresa_id", idEmpresa)
    .not("finalizado_at", "is", null)
    .gte("finalizado_at", inicio)
    .lt("finalizado_at", fin)
    .order("finalizado_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

// ---------------------------------------------------------------------------
// Rentabilidad por producto (Pareto)
// ---------------------------------------------------------------------------
export async function obtenerRankingProductos(
  empresaId: string,
  desde: string,
  hasta: string,
  limite = 8,
) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener ranking de productos");
  const { inicio, fin } = limitesFecha(desde, hasta);

  const { data, error } = await supabase
    .from("ingresos")
    .select("monto, producto_id, catalogo_productos(nombre, categoria)")
    .eq("empresa_id", idEmpresa)
    .not("producto_id", "is", null)
    .gte("fecha", inicio)
    .lt("fecha", fin);

  if (error) throw error;

  const acumulado = new Map<
    string,
    {
      productoId: string;
      nombre: string;
      categoria: string | null;
      ventas: number;
      totalGenerado: number;
    }
  >();

  for (const row of (data ?? []) as any[]) {
    const id = row.producto_id as string;
    const actual = acumulado.get(id) ?? {
      productoId: id,
      nombre: row.catalogo_productos?.nombre ?? "Sin nombre",
      categoria: row.catalogo_productos?.categoria ?? null,
      ventas: 0,
      totalGenerado: 0,
    };
    actual.ventas += 1;
    actual.totalGenerado += Number(row.monto ?? 0);
    acumulado.set(id, actual);
  }

  return [...acumulado.values()]
    .sort((a, b) => b.totalGenerado - a.totalGenerado)
    .slice(0, limite);
}

// ---------------------------------------------------------------------------
// Meta mensual / configuración / inventario
// ---------------------------------------------------------------------------
export async function obtenerMetaMensual(empresaId: string, periodo: string) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener meta mensual");

  const { data, error } = await supabase
    .from("metas_financieras")
    .select("id, periodo, monto_meta")
    .eq("empresa_id", idEmpresa)
    .eq("periodo", periodo)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function obtenerConfiguracionEmpresa(empresaId: string) {
  const idEmpresa = exigirEmpresaId(
    empresaId,
    "obtener configuración de empresa",
  );

  const { data, error } = await supabase
    .from("configuracion_empresa")
    .select("*")
    .eq("empresa_id", idEmpresa)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function obtenerFilamentos(empresaId: string) {
  const idEmpresa = exigirEmpresaId(empresaId, "obtener filamentos");

  const { data, error } = await supabase
    .from("filamentos")
    .select(
      "id, marca, material, color, color_hex, stock_gramos, capacidad_rollo_gramos, umbral_bajo_stock",
    )
    .eq("empresa_id", idEmpresa)
    .eq("activo", true)
    .order("stock_gramos", { ascending: true });

  if (error) throw error;
  return data ?? [];
}
