// src/features/inventario/mappers/inventarioMapper.ts
import type {
  Categoria,
  Filamento,
  Impresora,
  ItemCotizado,
  NuevaImpresora,
  NuevaPiezaStock,
  NuevoFilamento,
  PiezaStock,
} from "../types";

// ==========================================
// HELPERS PARA RELACIONES EMBEBIDAS (SUPABASE)
// ==========================================

type Embebido<T> = T | T[] | null | undefined;

function uno<T>(v: Embebido<T>): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

type CategoriaEmb = { nombre: string; color_hex: string | null };
type FilamentoEmb = {
  material: string;
  color: string | null;
  color_hex: string | null;
  marca: string | null;
};
type ImpresoraEmb = { modelo: string; marca: string | null };

// ==========================================
// TIPOS DE FILAS (DATABASE ROWS)
// ==========================================

type FilamentoRow = {
  id: string;
  marca: string | null;
  material: string;
  color: string | null;
  color_hex: string | null;
  capacidad_rollo_gramos: number;
  costo_compra: number;
  stock_gramos: number;
  umbral_bajo_stock: number | null;
  fecha_compra: string | null;
  proveedor: string | null;
  activo: boolean | null;
  empresa_id: string;
  imagen_url: string | null;
};

type ImpresoraRow = {
  id: string;
  marca: string | null;
  modelo: string;
  estado: string | null;
  pedido_actual: string | null;
  horas_uso_total: number | null;
  vida_util_horas: number;
  potencia_watts: number;
  costo_mantenimiento_hora: number;
  costo_compra: number;
  fecha_adquisicion: string | null;
  activa: boolean | null;
  empresa_id: string;
  imagen_url: string | null;
};

type CategoriaRow = {
  id: string;
  nombre: string;
  color_hex: string | null;
  orden: number | null;
};

type PiezaStockRow = {
  id: string;
  nombre: string;
  cantidad: number;
  precio_venta: number | null;
  asignada: boolean | null;
  cliente: string | null;
  fecha_impresion: string | null;
  cotizacion_id: string | null;
  cotizacion_item_id: string | null;
  imagen_url: string | null;
  umbral_stock_bajo: number | null;
  notas: string | null;
  created_at: string | null;
  categoria_id: string | null;
  impresora_id: string | null;
  filamento_id: string | null;
  peso_gramos: number | null;
  tiempo_impresion_horas: number | null;
  costo_estimado: number | null;
  categorias_producto?: Embebido<CategoriaEmb>;
  filamentos?: Embebido<FilamentoEmb>;
  impresoras?: Embebido<ImpresoraEmb>;
};

type CotizacionEmbebida = {
  empresa_id: string;
  cliente_nombre: string | null;
  codigo_cotizacion: number | null;
};

export type ItemCotizadoRow = {
  id: string;
  cotizacion_id: string;
  nombre_pieza: string;
  cantidad: number | null;
  peso_gramos: number | null;
  tiempo_impresion_horas: number | null;
  costo_subtotal_item: number | null;
  imagen_url: string | null;
  created_at: string | null;
  impresora_id: string | null;
  filamento_id: string | null;
  impresoras?: Embebido<ImpresoraEmb>;
  filamentos?: Embebido<FilamentoEmb>;
  cotizaciones: CotizacionEmbebida | CotizacionEmbebida[] | null;
};

// ==========================================
// FUNCIONES DE MAPEO: FILAMENTOS
// ==========================================

export function mapFilamentoRow(row: FilamentoRow): Filamento {
  return {
    id: row.id,
    marca: row.marca ?? "—",
    tipo: row.material,
    color: row.color ?? "—",
    colorHex: row.color_hex ?? "#999999",
    capacidadRolloGramos: Number(row.capacidad_rollo_gramos),
    costoCompra: Number(row.costo_compra),
    stockGramos: Number(row.stock_gramos),
    umbralBajoStock: Number(row.umbral_bajo_stock ?? 200),
    fechaCompra: row.fecha_compra,
    proveedor: row.proveedor ?? "—",
    activo: row.activo ?? true,
    imagenUrl: row.imagen_url ?? null,
  };
}

export function mapFilamentoToInsertRow(
  nuevo: NuevoFilamento,
  empresaId: string,
  imagenUrl: string | null = null,
) {
  return {
    empresa_id: empresaId,
    marca: nuevo.marca,
    material: nuevo.tipo,
    color: nuevo.color,
    color_hex: nuevo.colorHex,
    capacidad_rollo_gramos: nuevo.capacidadRolloGramos,
    costo_compra: nuevo.costoCompra,
    stock_gramos: nuevo.stockGramos,
    umbral_bajo_stock: nuevo.umbralBajoStock,
    fecha_compra: nuevo.fechaCompra,
    proveedor: nuevo.proveedor,
    imagen_url: imagenUrl,
  };
}

// ==========================================
// FUNCIONES DE MAPEO: IMPRESORAS
// ==========================================

export function mapImpresoraRow(row: ImpresoraRow): Impresora {
  return {
    id: row.id,
    modelo: row.modelo,
    marca: row.marca ?? "—",
    estado: (row.estado as Impresora["estado"]) ?? "disponible",
    pedidoActual: row.pedido_actual,
    horasUsoTotal: Number(row.horas_uso_total ?? 0),
    vidaUtilHoras: row.vida_util_horas,
    consumoWatts: Number(row.potencia_watts),
    costoMantenimientoHora: Number(row.costo_mantenimiento_hora),
    costoAdquisicion: Number(row.costo_compra),
    fechaAdquisicion: row.fecha_adquisicion,
    activa: row.activa ?? true,
    imagenUrl: row.imagen_url ?? null,
  };
}

export function mapImpresoraToInsertRow(
  nueva: NuevaImpresora,
  empresaId: string,
  imagenUrl: string | null = null,
) {
  return {
    empresa_id: empresaId,
    modelo: nueva.modelo,
    marca: nueva.marca,
    costo_compra: nueva.costoAdquisicion,
    vida_util_horas: nueva.vidaUtilHoras,
    potencia_watts: nueva.consumoWatts,
    costo_mantenimiento_hora: nueva.costoMantenimientoHora,
    imagen_url: imagenUrl,
  };
}

// ==========================================
// FUNCIONES DE MAPEO: CATEGORÍAS
// ==========================================

export function mapCategoriaRow(row: CategoriaRow): Categoria {
  return {
    id: row.id,
    nombre: row.nombre,
    colorHex: row.color_hex ?? "#6366f1",
    orden: Number(row.orden ?? 0),
  };
}

// ==========================================
// FUNCIONES DE MAPEO: PIEZAS EN STOCK
// ==========================================

export function mapPiezaStockRow(row: PiezaStockRow): PiezaStock {
  const umbral = Number(row.umbral_stock_bajo ?? 2);
  const cantidad = Number(row.cantidad ?? 0);
  const cat = uno(row.categorias_producto);
  const fil = uno(row.filamentos);
  const imp = uno(row.impresoras);

  return {
    id: row.id,
    nombre: row.nombre,
    cantidad,
    precioVenta: Number(row.precio_venta ?? 0),
    umbralStockBajo: umbral,
    bajoStock: cantidad <= umbral,
    imagenUrl: row.imagen_url ?? null,
    notas: row.notas,
    fechaImpresion: row.fecha_impresion,
    creadoEn: row.created_at,
    cotizacionId: row.cotizacion_id,
    cotizacionItemId: row.cotizacion_item_id,
    categoriaId: row.categoria_id,
    categoriaNombre: cat?.nombre ?? null,
    categoriaColor: cat?.color_hex ?? null,
    impresoraId: row.impresora_id,
    impresoraModelo: imp?.modelo ?? null,
    impresoraMarca: imp?.marca ?? null,
    filamentoId: row.filamento_id,
    materialTipo: fil?.material ?? null,
    materialColor: fil?.color ?? null,
    materialColorHex: fil?.color_hex ?? null,
    materialMarca: fil?.marca ?? null,
    pesoGramos: Number(row.peso_gramos ?? 0),
    tiempoImpresionHoras: Number(row.tiempo_impresion_horas ?? 0),
    costoEstimado: Number(row.costo_estimado ?? 0),
    asignada: row.asignada ?? false,
    cliente: row.cliente,
  };
}

export function mapPiezaToInsertRow(
  nueva: NuevaPiezaStock,
  empresaId: string,
  userId: string,
) {
  return {
    empresa_id: empresaId,
    user_id: userId,
    cotizacion_id: nueva.cotizacionId,
    cotizacion_item_id: nueva.cotizacionItemId,
    nombre: nueva.nombre,
    cantidad: nueva.cantidad,
    precio_venta: nueva.precioVenta,
    umbral_stock_bajo: nueva.umbralStockBajo,
    categoria_id: nueva.categoriaId,
    impresora_id: nueva.impresoraId,
    filamento_id: nueva.filamentoId,
    peso_gramos: nueva.pesoGramos,
    tiempo_impresion_horas: nueva.tiempoImpresionHoras,
    costo_estimado: nueva.costoEstimado,
    fecha_impresion: nueva.fechaImpresion,
    imagen_url: nueva.imagenUrl,
    notas: nueva.notas,
  };
}

// ==========================================
// FUNCIONES DE MAPEO: ITEMS COTIZADOS
// ==========================================

export function mapItemCotizadoRow(row: ItemCotizadoRow): ItemCotizado {
  const cot = uno(row.cotizaciones);
  const imp = uno(row.impresoras);
  const fil = uno(row.filamentos);

  return {
    id: row.id,
    cotizacionId: row.cotizacion_id,
    nombre: row.nombre_pieza,
    cantidad: Number(row.cantidad ?? 1),
    pesoGramos: Number(row.peso_gramos ?? 0),
    tiempoImpresionHoras: Number(row.tiempo_impresion_horas ?? 0),
    costoSubtotal: Number(row.costo_subtotal_item ?? 0),
    imagenUrl: row.imagen_url ?? null,
    clienteNombre: cot?.cliente_nombre ?? null,
    codigoCotizacion: cot?.codigo_cotizacion ?? null,
    creadoEn: row.created_at,
    impresoraId: row.impresora_id,
    filamentoId: row.filamento_id,
    impresoraModelo: imp?.modelo ?? null,
    impresoraMarca: imp?.marca ?? null,
    materialTipo: fil?.material ?? null,
    materialColor: fil?.color ?? null,
  };
}