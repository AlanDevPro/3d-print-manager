// src/features/cotizacion/utils/calcularCotizacion.ts
//
// 🆕 Cambio principal: `item.filamento` (uno solo, global) fue reemplazado por
// `item.filamentos` (catálogo completo). Cada pieza trae su propio
// `filamento_id` y este archivo resuelve el filamento correspondiente DENTRO
// del map de piezas, por lo que el costo de material/depreciación de cada
// pieza usa su propio material (PLA, PETG, etc.) en vez de uno compartido.
//
// ⚠️ Ajusta en tu `types/index.ts`:
//   - `PiezaInput` (o como se llame el item de `piezas` en CotizacionMultiItemInput):
//       agrega `filamento_id: string;`
//   - `CotizacionMultiItemInput`: cambia `filamento: FilamentoItem;`
//       por `filamentos: FilamentoItem[];`
//   - `DesglosePiezaResultado`: agrega `filamento_id: string;`
//       (útil para guardar el material real de cada pieza en cotizacion_items)

import {
  ConfiguracionEmpresa,
  CotizacionMultiItemInput,
  DesglosePiezaResultado,
  ReglaMargenGanancia,
  ResultadoCotizacion,
} from "../types";

function obtenerMargenAplicable(
  reglaMargenId?: string,
  config?: ConfiguracionEmpresa,
  reglasMargen?: ReglaMargenGanancia[],
  margenOverridePct?: number,
): number {
  if (
    margenOverridePct !== undefined &&
    margenOverridePct !== null &&
    !isNaN(Number(margenOverridePct))
  ) {
    return Number(margenOverridePct);
  }

  if (reglaMargenId && reglasMargen && reglasMargen.length > 0) {
    const reglaSeleccionada = reglasMargen.find(
      (regla) => regla.id === reglaMargenId,
    );
    if (
      reglaSeleccionada &&
      reglaSeleccionada.margen_ganancia_pct !== undefined
    ) {
      return Number(reglaSeleccionada.margen_ganancia_pct);
    }
  }

  return Number(config?.margen_ganancia_defecto_pct ?? 30);
}

export function calcularCotizacion(
  item: CotizacionMultiItemInput,
  config: ConfiguracionEmpresa,
  reglasMargen?: ReglaMargenGanancia[],
  margenGananciaOverridePct?: number,
): ResultadoCotizacion {
  const {
    piezas,
    tiempo_preparacion_minutos = 0,
    tiempo_postprocesado_minutos = 0,
    impresora,
    filamentos, // 🆕 catálogo completo — antes era `filamento` (uno solo)
    porcentaje_riesgo = 0,
    precio_personalizacion = 0,
    regla_margen_id,
  } = item;

  if (!piezas || piezas.length === 0) {
    throw new Error("Debes agregar al menos una pieza para cotizar.");
  }

  // --------------------------------------------------------------------
  // Tarifas base COMPARTIDAS por todas las piezas (impresora y mano de obra
  // siguen siendo globales a la cotización; solo el material cambió a ser
  // por pieza).
  // --------------------------------------------------------------------
  const tasaHoraHombre = Number(config?.costo_mano_obra_hora || 0);
  const vidaUtilHoras = Number(impresora?.vida_util_horas || 0);
  const costoCompraImpresora = Number(impresora?.costo_compra || 0);
  const potenciaKw = Number(impresora?.potencia_watts || 0) / 1000;
  const costoKwh = Number(config?.costo_kwh || 0);

  const horasTrabajoManual =
    ((Number(tiempo_preparacion_minutos) || 0) +
      (Number(tiempo_postprocesado_minutos) || 0)) /
    60;

  // --------------------------------------------------------------------
  // 1. COSTOS DIRECTOS POR PIEZA (Material, Depreciación y Energía)
  //
  //    ⚠️ peso_gramos y tiempo_impresion_* del formulario representan el
  //    TOTAL del lote de esa pieza, por eso NO se multiplican por
  //    `cantidad` para material/depreciación/energía.
  //
  //    🆕 El material de cada pieza ahora se resuelve aquí, buscando
  //    `p.filamento_id` dentro de `filamentos` (catálogo completo).
  // --------------------------------------------------------------------
  const piezasCalculadas = piezas.map((p, idx) => {
    const id = p.id || `pieza-${idx + 1}`;
    const etiqueta = p.nombre_pieza || `Pieza ${idx + 1}`;

    const filamentoPieza = filamentos.find((f: any) => f.id === p.filamento_id);
    if (!filamentoPieza) {
      throw new Error(
        `${etiqueta}: no tiene un material/filamento válido seleccionado.`,
      );
    }

    const capacidadRollo = Number(
      (filamentoPieza as any).capacidad_rollo_gramos || 0,
    );
    const costoCompraFilamento = Number(
      (filamentoPieza as any).costo_compra || 0,
    );

    const cantidadNum = Math.max(1, Number(p.cantidad) || 1);
    const pesoGramosNum = Number(p.peso_gramos) || 0; // peso TOTAL del lote
    const horasImpresionTotal =
      (Number(p.tiempo_impresion_horas) || 0) +
      (Number(p.tiempo_impresion_minutos) || 0) / 60; // tiempo TOTAL del lote

    // Costos TOTALES del lote de esta pieza (sin multiplicar por cantidad)
    const costo_material_total =
      capacidadRollo > 0
        ? pesoGramosNum * (costoCompraFilamento / capacidadRollo)
        : 0;

    const costo_depreciacion_total =
      vidaUtilHoras > 0
        ? horasImpresionTotal * (costoCompraImpresora / vidaUtilHoras)
        : 0;

    const costo_energia_total = potenciaKw * horasImpresionTotal * costoKwh;

    const subtotal_directo_pieza =
      costo_material_total + costo_depreciacion_total + costo_energia_total;

    // 🔩 Accesorio de la pieza (opcional): SÍ se multiplica por cantidad,
    // porque cada unidad física lleva su propio accesorio.
    const tieneAccesorio = Boolean(
      p.tiene_accesorio && p.accesorio_nombre?.trim(),
    );
    const costoUnitarioAccesorio = tieneAccesorio
      ? Number(p.accesorio_costo_unitario) || 0
      : 0;
    const costoAccesorioTotalPieza = costoUnitarioAccesorio * cantidadNum;

    return {
      id,
      nombre_pieza: p.nombre_pieza || `Pieza ${idx + 1}`,
      cantidad: cantidadNum,
      peso_gramos: pesoGramosNum,
      tiempo_impresion_horas: Number(p.tiempo_impresion_horas) || 0,
      tiempo_impresion_minutos: Number(p.tiempo_impresion_minutos) || 0,
      filamento_id: p.filamento_id, // 🆕 se guarda para persistir el material real de esta pieza
      // Los campos "_unit" son el promedio POR PIEZA INDIVIDUAL.
      costo_material_unit:
        cantidadNum > 0 ? costo_material_total / cantidadNum : 0,
      costo_amortizacion_unit:
        cantidadNum > 0 ? costo_depreciacion_total / cantidadNum : 0,
      costo_energia_unit:
        cantidadNum > 0 ? costo_energia_total / cantidadNum : 0,
      costo_subtotal_unit:
        cantidadNum > 0 ? subtotal_directo_pieza / cantidadNum : 0,
      costo_material: costo_material_total,
      costo_depreciacion: costo_depreciacion_total,
      costo_energia: costo_energia_total,
      subtotal_directo_pieza,
      tiene_accesorio: tieneAccesorio,
      accesorio_nombre: tieneAccesorio ? p.accesorio_nombre!.trim() : undefined,
      accesorio_descripcion: tieneAccesorio
        ? p.accesorio_descripcion?.trim() || undefined
        : undefined,
      costo_accesorio_unit: costoUnitarioAccesorio,
      costo_accesorio_total: costoAccesorioTotalPieza,
    };
  });

  // --------------------------------------------------------------------
  // 2. MANO DE OBRA: Costo FIJO del proyecto (calculado una sola vez).
  // --------------------------------------------------------------------
  const costo_mano_obra_total = horasTrabajoManual * tasaHoraHombre;

  const sumaSubtotalesPiezas = piezasCalculadas.reduce(
    (acc, p) => acc + p.subtotal_directo_pieza,
    0,
  );

  const subtotal_costo_directo_total =
    sumaSubtotalesPiezas + costo_mano_obra_total;

  const cantidadTotalUnidades = piezasCalculadas.reduce(
    (acc, p) => acc + p.cantidad,
    0,
  );

  const pesoTotalGramos = piezasCalculadas.reduce(
    (acc, p) => acc + p.peso_gramos,
    0,
  );

  const costoAccesoriosTotalProyecto = piezasCalculadas.reduce(
    (acc, p) => acc + p.costo_accesorio_total,
    0,
  );

  // --------------------------------------------------------------------
  // 3. RIESGO (una sola vez, sobre el costo directo total)
  // --------------------------------------------------------------------
  const porcentajeRiesgoAplicado =
    porcentaje_riesgo > 0
      ? porcentaje_riesgo
      : Number(config?.tasa_fallo_defecto_pct || 0);
  const fondo_riesgo_total =
    subtotal_costo_directo_total * (porcentajeRiesgoAplicado / 100);

  const costo_base_total = subtotal_costo_directo_total + fondo_riesgo_total;

  // --------------------------------------------------------------------
  // 4. UTILIDAD, PERSONALIZACIÓN y ACCESORIOS (una sola vez, sobre el total)
  // --------------------------------------------------------------------
  const porcentajeUtilidad = obtenerMargenAplicable(
    regla_margen_id,
    config,
    reglasMargen,
    margenGananciaOverridePct,
  );

  const utilidad_h = porcentajeUtilidad / 100;
  if (utilidad_h >= 1) {
    throw new Error(
      "El porcentaje de utilidad no puede ser igual o mayor al 100%.",
    );
  }

  const precio_venta_base_total =
    utilidad_h > 0 ? costo_base_total / (1 - utilidad_h) : costo_base_total;

  const personalizacionNum = Number(precio_personalizacion) || 0;

  const precio_final_total =
    precio_venta_base_total + personalizacionNum + costoAccesoriosTotalProyecto;

  const monto_ganancia_total = precio_venta_base_total - costo_base_total;

  // --------------------------------------------------------------------
  // 5. Prorrateo informativo por pieza (Mano de obra, riesgo, utilidad).
  // --------------------------------------------------------------------
  const piezasResultado: DesglosePiezaResultado[] = piezasCalculadas.map(
    (p) => {
      const proporcion =
        sumaSubtotalesPiezas > 0
          ? p.subtotal_directo_pieza / sumaSubtotalesPiezas
          : 0;

      const costo_mano_obra_pieza = costo_mano_obra_total * proporcion;
      const costo_fallos_pieza = fondo_riesgo_total * proporcion;
      const costo_base_pieza =
        p.subtotal_directo_pieza + costo_mano_obra_pieza + costo_fallos_pieza;
      const monto_ganancia_pieza = monto_ganancia_total * proporcion;
      const precio_personalizacion_pieza = personalizacionNum * proporcion;

      const precio_total_pieza =
        costo_base_pieza +
        monto_ganancia_pieza +
        precio_personalizacion_pieza +
        p.costo_accesorio_total;

      return {
        ...p,
        costo_mano_obra: costo_mano_obra_pieza,
        costo_mano_obra_unit:
          p.cantidad > 0 ? costo_mano_obra_pieza / p.cantidad : 0,
        proporcion_pct: proporcion * 100,
        costo_fallos_pieza,
        costo_base_pieza,
        monto_ganancia_pieza,
        precio_personalizacion_pieza,
        precio_total_pieza,
        precio_unitario_pieza:
          p.cantidad > 0 ? precio_total_pieza / p.cantidad : 0,
      };
    },
  );

  // --------------------------------------------------------------------
  // 6. RETORNO DE TOTALES Y DESGLOSE GLOBAL
  // --------------------------------------------------------------------
  const costoMaterialTotal = piezasCalculadas.reduce(
    (a, p) => a + p.costo_material,
    0,
  );
  const costoDepreciacionTotal = piezasCalculadas.reduce(
    (a, p) => a + p.costo_depreciacion,
    0,
  );
  const costoEnergiaTotal = piezasCalculadas.reduce(
    (a, p) => a + p.costo_energia,
    0,
  );

  return {
    nombre_pieza: piezasCalculadas[0]?.nombre_pieza,
    cantidad: cantidadTotalUnidades,
    peso_gramos: pesoTotalGramos,
    precio_por_pieza:
      cantidadTotalUnidades > 0
        ? precio_final_total / cantidadTotalUnidades
        : 0,
    costo_total_proyecto: precio_final_total,
    costo_directo_total: subtotal_costo_directo_total,
    costo_indirecto_total: 0,
    costo_fallos_total: fondo_riesgo_total,
    subtotal_costo_base: costo_base_total,
    monto_ganancia: monto_ganancia_total,
    monto_impuesto: 0,
    precio_final: precio_final_total,
    margen_ganancia_aplicado_pct: porcentajeUtilidad,
    precio_personalizacion: personalizacionNum,
    costo_adicional_accesorios: costoAccesoriosTotalProyecto,
    piezas: piezasResultado,
    desglose: {
      costo_material_unit:
        cantidadTotalUnidades > 0
          ? costoMaterialTotal / cantidadTotalUnidades
          : 0,
      costo_filamento_unit:
        cantidadTotalUnidades > 0
          ? costoMaterialTotal / cantidadTotalUnidades
          : 0,
      costo_energia_unit:
        cantidadTotalUnidades > 0
          ? costoEnergiaTotal / cantidadTotalUnidades
          : 0,
      costo_amortizacion_unit:
        cantidadTotalUnidades > 0
          ? costoDepreciacionTotal / cantidadTotalUnidades
          : 0,
      costo_mantenimiento_unit: 0,
      costo_mano_obra_unit:
        cantidadTotalUnidades > 0
          ? costo_mano_obra_total / cantidadTotalUnidades
          : 0,
      costo_subtotal_unit:
        cantidadTotalUnidades > 0
          ? subtotal_costo_directo_total / cantidadTotalUnidades
          : 0,
      costo_subtotal_item: subtotal_costo_directo_total,
      costo_material: costoMaterialTotal,
      costo_energia: costoEnergiaTotal,
      costo_depreciacion: costoDepreciacionTotal,
      costo_mano_obra: costo_mano_obra_total,
      costo_fallos: fondo_riesgo_total,
      costo_accesorios: costoAccesoriosTotalProyecto,
      subtotal_costo_base: costo_base_total,
      subtotal_costo_directo: subtotal_costo_directo_total,
      costo_total_unidad:
        cantidadTotalUnidades > 0
          ? costo_base_total / cantidadTotalUnidades
          : 0,
      precio_unidad_sugerido:
        cantidadTotalUnidades > 0
          ? precio_final_total / cantidadTotalUnidades
          : 0,
      precio_total_sugerido: precio_final_total,
      margen_aplicado_pct: porcentajeUtilidad,
    },
  };
}
