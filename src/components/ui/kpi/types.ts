import type { IconName } from "../types";

export type KpiTendenciaTipo = "positiva" | "negativa" | "neutra";

export interface KpiTendencia {
  /** Ej: "+12% vs mes pasado" */
  texto: string;
  tipo: KpiTendenciaTipo;
}

export interface KpiItem {
  id: string;
  icono: IconName;
  /** Color del icono (el fondo se deriva automáticamente). */
  color: string;
  valor: string;
  label: string;
  /** Línea de contexto (solo variante detallada). Ej: "Esperan tu respuesta". */
  detalle?: string;
  /** Tendencia con color e icono (solo variante detallada). Tiene prioridad sobre `detalle`. */
  tendencia?: KpiTendencia;
  /** Mini gráfica de tendencia (solo variante detallada). */
  serie?: number[];
  onPress?: () => void;
}

export type KpiVariante = "compacta" | "detallada";
