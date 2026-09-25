// src/features/cotizacion/hooks/useAutoCalculoCotizacion.ts
import { useEffect, useRef } from "react";

import type { UseCotizacionReturn } from "@/features/cotizacion/hooks/useCotizacion";
import type {
  ConfiguracionEmpresa,
  ReglaMargenGanancia,
} from "@/features/materiales/types";

interface UseAutoCalculoCotizacionParams {
  /** Solo se calcula cuando la validación secuencial está 100% completa */
  habilitado: boolean;
  form: UseCotizacionReturn["form"];
  piezas: UseCotizacionReturn["piezas"];
  calcular: UseCotizacionReturn["calcular"];
  /**
   * Configuración viva de la empresa (costo_kwh, costo_mano_obra_hora,
   * tasa_fallo_defecto_pct, margen_ganancia_defecto_pct,
   * tiempo_dedicacion_minutos, etc.). Debe ser el mismo objeto que llega
   * por Realtime desde useMaterialesTaller, para que un cambio en la BD
   * dispare un recálculo automático aunque el usuario no toque el form.
   */
  config: ConfiguracionEmpresa | null;
  /** Reglas de margen vigentes, por si cambia alguna regla usada en el form */
  reglasMargen?: ReglaMargenGanancia[];
  /** ms de espera tras el último cambio antes de recalcular */
  debounceMs?: number;
}

/**
 * Motor de cálculo en tiempo real.
 *
 * Reglas:
 *  - NUNCA calcula si `habilitado` es false (evita cotizar sin filamento/impresora).
 *  - Calcula una sola vez por combinación de datos (firma), incluso si `calcular`
 *    falla, para no entrar en un bucle de reintentos cada 350 ms.
 *  - La firma incluye TODOS los campos que en useCotizacion invalidan el
 *    resultado, incluida la foto de cada pieza y sus datos de accesorio,
 *    Y TAMBIÉN los valores vivos de `config` y `reglasMargen`. Así, si el
 *    admin cambia el costo de mano de obra, el costo del kWh, la tasa de
 *    fallos, el margen por defecto o el tiempo de dedicación en la base de
 *    datos (llega por Realtime), la firma cambia y el precio se recalcula
 *    automáticamente sin que el usuario tenga que tocar el formulario.
 */
export function useAutoCalculoCotizacion({
  habilitado,
  form,
  piezas,
  calcular,
  config,
  reglasMargen,
  debounceMs = 350,
}: UseAutoCalculoCotizacionParams) {
  const firma = JSON.stringify({
    filamento_id: form.filamento_id,
    impresora_id: form.impresora_id,
    regla_margen_id: form.regla_margen_id,
    margen_ganancia_pct: form.margen_ganancia_pct,
    porcentaje_riesgo: form.porcentaje_riesgo,
    precio_personalizacion: form.precio_personalizacion,
    precio_mayorista: form.precio_mayorista,
    precio_minorista: form.precio_minorista,
    tiempo_preparacion_minutos: form.tiempo_preparacion_minutos,
    tiempo_postprocesado_minutos: form.tiempo_postprocesado_minutos,
    piezas: piezas.map((p) => ({
      id: p.id,
      nombre_pieza: p.nombre_pieza,
      peso_gramos: p.peso_gramos,
      cantidad: p.cantidad,
      tiempo_impresion_horas: p.tiempo_impresion_horas,
      tiempo_impresion_minutos: p.tiempo_impresion_minutos,
      foto_pieza: p.foto_pieza,
      tiene_accesorio: p.tiene_accesorio,
      accesorio_nombre: p.accesorio_nombre,
      accesorio_costo_unitario: p.accesorio_costo_unitario,
      accesorio_descripcion: p.accesorio_descripcion,
    })),
    // 🔴 Clave para el tiempo real: si cualquiera de estos valores cambia
    // en configuracion_empresa (vía Realtime), la firma cambia y se
    // dispara un recálculo automático.
    config: config
      ? {
          costo_kwh: config.costo_kwh,
          costo_mano_obra_hora: config.costo_mano_obra_hora,
          tasa_fallo_defecto_pct: config.tasa_fallo_defecto_pct,
          margen_ganancia_defecto_pct: config.margen_ganancia_defecto_pct,
          tiempo_dedicacion_minutos: config.tiempo_dedicacion_minutos,
          impuesto_pct: config.impuesto_pct,
          // updated_at como red de seguridad: cubre cualquier otro campo
          // de configuracion_empresa que se agregue en el futuro.
          updated_at: config.updated_at,
        }
      : null,
    reglasMargen: (reglasMargen ?? []).map((r) => ({
      id: r.id,
      margen_ganancia_pct: r.margen_ganancia_pct,
    })),
  });

  const firmaIntentada = useRef<string | null>(null);
  const calcularRef = useRef(calcular);

  useEffect(() => {
    calcularRef.current = calcular;
  }, [calcular]);

  useEffect(() => {
    if (!habilitado) {
      firmaIntentada.current = null;
      return;
    }

    if (firmaIntentada.current === firma) return;

    const timer = setTimeout(() => {
      firmaIntentada.current = firma;
      calcularRef.current();
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [habilitado, firma, debounceMs]);
}
