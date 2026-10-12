// src/features/cotizacion/services/cotizacionItemsHistorialService.ts
//
// 🆕 Nuevo servicio: trae piezas de `cotizacion_items` ya cotizadas antes,
// para el flujo "Otra pieza" → "Pieza ya cotizada". Ajusta el nombre de
// columnas/relaciones si tu esquema real difiere (por ejemplo si la relación
// `filamentos` en cotizacion_items no está nombrada así en Supabase).

import { supabase } from "../../../../supabase/client";
import type { CotizacionItemHistorial } from "../types";

const LIMITE_RECIENTES = 5;
const LIMITE_BUSQUEDA = 20;

function mapRowToHistorial(row: any): CotizacionItemHistorial {
  const horasDecimales = Number(row.tiempo_impresion_horas) || 0;
  const horasEnteras = Math.floor(horasDecimales);
  const minutosRestantes = Math.round((horasDecimales - horasEnteras) * 60);

  const accesorioRow = row.cotizacion_item_accesorios?.[0];
  const filamentoRow = row.filamentos;

  return {
    id: row.id,
    nombre_pieza: row.nombre_pieza,
    peso_gramos: Number(row.peso_gramos) || 0,
    cantidad: Number(row.cantidad) || 1,
    tiempo_impresion_horas: horasEnteras,
    tiempo_impresion_minutos: minutosRestantes,
    imagen_url: row.imagen_url ?? null,
    filamento_id: row.filamento_id ?? null,
    filamento_nombre: filamentoRow
      ? `${filamentoRow.tipo_material ?? filamentoRow.material ?? ""}${
          filamentoRow.color ? " · " + filamentoRow.color : ""
        }`.trim()
      : null,
    tiene_accesorio: Boolean(accesorioRow),
    accesorio_nombre: accesorioRow?.accesorios?.nombre,
    accesorio_costo_unitario: accesorioRow?.costo_unitario_aplicado,
    accesorio_descripcion: accesorioRow?.accesorios?.descripcion,
    fecha: row.cotizaciones?.created_at ?? "",
    cliente_nombre: row.cotizaciones?.cliente_nombre ?? undefined,
  };
}

const SELECT_HISTORIAL = `
  id, nombre_pieza, peso_gramos, cantidad, tiempo_impresion_horas, imagen_url, filamento_id,
  filamentos:filamento_id ( material, color ),
  cotizacion_item_accesorios ( costo_unitario_aplicado, accesorios ( nombre, descripcion ) ),
  cotizaciones!inner ( empresa_id, created_at, cliente_nombre )
`;

export async function obtenerCotizacionItemsRecientes(
  empresaId: string,
): Promise<CotizacionItemHistorial[]> {
  const { data, error } = await supabase
    .from("cotizacion_items")
    .select(SELECT_HISTORIAL)
    .eq("cotizaciones.empresa_id", empresaId)
    .order("created_at", { ascending: false, referencedTable: "cotizaciones" })
    .limit(LIMITE_RECIENTES);

  if (error) throw error;
  return (data ?? []).map(mapRowToHistorial);
}

export async function buscarCotizacionItemsPorNombre(
  empresaId: string,
  query: string,
): Promise<CotizacionItemHistorial[]> {
  const texto = query.trim();
  if (!texto) return obtenerCotizacionItemsRecientes(empresaId);

  const { data, error } = await supabase
    .from("cotizacion_items")
    .select(SELECT_HISTORIAL)
    .eq("cotizaciones.empresa_id", empresaId)
    .ilike("nombre_pieza", `%${texto}%`)
    .order("created_at", { ascending: false, referencedTable: "cotizaciones" })
    .limit(LIMITE_BUSQUEDA);

  if (error) throw error;
  return (data ?? []).map(mapRowToHistorial);
}
