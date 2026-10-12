// src/features/cotizacion/hooks/useAutoCalculoCotizacion.ts
//
// 🆕 Único cambio real: la firma ya no incluye `form.filamento_id` (ese
// campo desapareció del form global); ahora incluye `p.filamento_id` dentro
// del map de piezas, para que un cambio de material en cualquier pieza
// dispare el recálculo automático igual que antes.

import { useEffect, useRef } from "react";

import type { UseCotizacionReturn } from "@/features/cotizacion/hooks/useCotizacion";
import type {
  ConfiguracionEmpresa,
  ReglaMargenGanancia,
} from "@/features/materiales/types";

interface UseAutoCalculoCotizacionParams {
  habilitado: boolean;
  form: UseCotizacionReturn["form"];
  piezas: UseCotizacionReturn["piezas"];
  calcular: UseCotizacionReturn["calcular"];
  config: ConfiguracionEmpresa | null;
  reglasMargen?: ReglaMargenGanancia[];
  debounceMs?: number;
}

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
      // 🆕 el material ahora vive en la pieza: si cambia, debe recalcular
      filamento_id: p.filamento_id,
      tiene_accesorio: p.tiene_accesorio,
      accesorio_nombre: p.accesorio_nombre,
      accesorio_costo_unitario: p.accesorio_costo_unitario,
      accesorio_descripcion: p.accesorio_descripcion,
    })),
    config: config
      ? {
          costo_kwh: config.costo_kwh,
          costo_mano_obra_hora: config.costo_mano_obra_hora,
          tasa_fallo_defecto_pct: config.tasa_fallo_defecto_pct,
          margen_ganancia_defecto_pct: config.margen_ganancia_defecto_pct,
          tiempo_dedicacion_minutos: config.tiempo_dedicacion_minutos,
          impuesto_pct: config.impuesto_pct,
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
