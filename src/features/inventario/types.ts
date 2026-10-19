/**
 * Tipos y Definiciones para el Módulo de Inventario
 */

// ==========================================
// TABS Y FILTROS DE LA VISTA
// ==========================================

export type SubPestanaInventario = "filamentos" | "piezas" | "impresoras" | "categorias";

export type EstadoImpresora =
  | "imprimiendo"
  | "disponible"
  | "inactiva"
  | "mantenimiento";

export type FiltroEstadoPieza = "todos" | "sin_asignar" | "asignada";
export type FiltroStockPieza = "todos" | "bajo" | "disponible";

// ==========================================
// CATEGORÍAS
// ==========================================

export type Categoria = {
  id: string;
  nombre: string;
  colorHex: string;
  orden: number;
};

// ==========================================
// FILAMENTOS
// ==========================================

export type Filamento = {
  id: string;
  marca: string;
  tipo: string;
  color: string;
  colorHex: string;
  capacidadRolloGramos: number;
  costoCompra: number;
  stockGramos: number;
  umbralBajoStock: number;
  fechaCompra: string | null;
  proveedor: string;
  activo: boolean;
  imagenUrl: string | null;
};

export type NuevoFilamento = Omit<Filamento, "id" | "activo" | "imagenUrl"> & {
  imagenFile?: File | string | null;
  imagenUrl?: File | string | null;
};

// ==========================================
// IMPRESORAS
// ==========================================

export type Impresora = {
  id: string;
  modelo: string;
  marca: string;
  estado: EstadoImpresora;
  pedidoActual: string | null;
  horasUsoTotal: number;
  vidaUtilHoras: number;
  consumoWatts: number;
  costoMantenimientoHora: number;
  costoAdquisicion: number;
  fechaAdquisicion: string | null;
  activa: boolean;
  imagenUrl: string | null;
};

export type NuevaImpresora = {
  modelo: string;
  marca: string;
  costoAdquisicion: number;
  vidaUtilHoras: number;
  consumoWatts: number;
  costoMantenimientoHora: number;
  imagenUrl?: File | string | null;
  imagenFile?: File | string | null;
};

// ==========================================
// PIEZAS EN STOCK
// ==========================================

export type PiezaStock = {
  id: string;
  nombre: string;
  cantidad: number;
  precioVenta: number;
  umbralStockBajo: number;
  bajoStock: boolean;
  imagenUrl: string | null;
  notas: string | null;
  fechaImpresion: string | null;
  creadoEn: string | null;
  
  // Relaciones e información técnica
  cotizacionId: string | null;
  cotizacionItemId: string | null;
  categoriaId: string | null;
  categoriaNombre: string | null;
  categoriaColor: string | null;
  impresoraId: string | null;
  impresoraModelo: string | null;
  impresoraMarca: string | null;
  filamentoId: string | null;
  materialTipo: string | null;
  materialColor: string | null;
  materialColorHex: string | null;
  materialMarca: string | null;
  
  pesoGramos: number; // Por unidad
  tiempoImpresionHoras: number; // Por unidad
  costoEstimado: number; // Por unidad

  /** @deprecated Campo legado, ya no se usa en la UI del catálogo actual */
  asignada: boolean;
  /** @deprecated Campo legado, ya no se usa en la UI del catálogo actual */
  cliente: string | null;
};

export type NuevaPiezaStock = {
  cotizacionId: string | null;
  cotizacionItemId: string | null;
  nombre: string;
  cantidad: number;
  precioVenta: number;
  umbralStockBajo: number;
  categoriaId: string | null;
  impresoraId: string | null;
  filamentoId: string | null;
  pesoGramos: number;
  tiempoImpresionHoras: number;
  costoEstimado: number;
  fechaImpresion: string | null;
  imagenUrl: string | null;
  notas: string | null;
};

// ==========================================
// ITEMS COTIZADOS
// ==========================================

/** Pieza ya cotizada (cotizacion_items + datos de su cotización y relaciones técnicas) */
export type ItemCotizado = {
  id: string;
  cotizacionId: string;
  nombre: string;
  cantidad: number;
  pesoGramos: number;
  tiempoImpresionHoras: number;
  costoSubtotal: number;
  imagenUrl: string | null;
  clienteNombre: string | null;
  codigoCotizacion: number | null;
  creadoEn: string | null;
  impresoraId: string | null;
  filamentoId: string | null;
  impresoraModelo: string | null;
  impresoraMarca: string | null;
  materialTipo: string | null;
  materialColor: string | null;
};