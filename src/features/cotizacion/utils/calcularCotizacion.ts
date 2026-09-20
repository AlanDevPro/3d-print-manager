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
    filamento,
    porcentaje_riesgo = 0,
    precio_personalizacion = 0,
    regla_margen_id,
  } = item;

  if (!piezas || piezas.length === 0) {
    throw new Error("Debes agregar al menos una pieza para cotizar.");
  }

  // --------------------------------------------------------------------
  // Tarifas base (compartidas por todas las piezas)
  // --------------------------------------------------------------------
  const capacidadRollo = Number(filamento?.capacidad_rollo_gramos || 0);
  const costoCompraFilamento = Number(filamento?.costo_compra || 0);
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
  // 1. COSTOS DIRECTOS POR PIEZA (Material, Depreciación y Energía - SIN mano de obra)
  //    + costo de accesorio propio de la pieza (si tiene), calculado APARTE.
  // --------------------------------------------------------------------
  const piezasCalculadas = piezas.map((p, idx) => {
    const id = p.id || `pieza-${idx + 1}`;
    const cantidadNum = Math.max(1, Number(p.cantidad) || 1);
    const pesoGramosNum = Number(p.peso_gramos) || 0;
    const horasImpresionTotal =
      (Number(p.tiempo_impresion_horas) || 0) +
      (Number(p.tiempo_impresion_minutos) || 0) / 60;

    const costo_material_a =
      capacidadRollo > 0
        ? pesoGramosNum * (costoCompraFilamento / capacidadRollo)
        : 0;

    const depreciacion_c =
      vidaUtilHoras > 0
        ? horasImpresionTotal * (costoCompraImpresora / vidaUtilHoras)
        : 0;

    const costo_energia_d = potenciaKw * horasImpresionTotal * costoKwh;

    const costo_subtotal_unit =
      costo_material_a + depreciacion_c + costo_energia_d;

    // 🔩 Accesorio de la pieza (opcional): costo_unitario_accesorio * cantidad
    // de ESTA pieza únicamente. No entra al costo directo ni recibe riesgo/
    // utilidad, igual que el precio de personalización.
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
      costo_material_unit: costo_material_a,
      costo_amortizacion_unit: depreciacion_c,
      costo_energia_unit: costo_energia_d,
      costo_subtotal_unit,
      costo_material: costo_material_a * cantidadNum,
      costo_depreciacion: depreciacion_c * cantidadNum,
      costo_energia: costo_energia_d * cantidadNum,
      subtotal_directo_pieza: costo_subtotal_unit * cantidadNum,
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
  // 2. MANO DE OBRA: Costo FIJO del proyecto (calculado una sola vez)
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
    (acc, p) => acc + p.peso_gramos * p.cantidad,
    0,
  );

  // Suma de accesorios de TODAS las piezas que los tengan. Es un costo
  // aparte: no forma parte del costo directo ni de la base de riesgo/utilidad.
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

  // El costo de accesorios se suma directo al precio final, igual que la
  // personalización: no recibe riesgo ni utilidad, es un costo aparte.
  const precio_final_total =
    precio_venta_base_total + personalizacionNum + costoAccesoriosTotalProyecto;

  const monto_ganancia_total = precio_venta_base_total - costo_base_total;

  // --------------------------------------------------------------------
  // 5. Prorrateo informativo por pieza (Mano de obra, riesgo, utilidad, etc.)
  //    El costo de accesorio NO se prorratea: pertenece 100% a su propia pieza.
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

      // El accesorio de esta pieza (si lo tiene) se suma directo, sin prorratear.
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
