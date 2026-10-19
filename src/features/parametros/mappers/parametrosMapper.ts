import {
  CotizacionWebValores,
  ImpresoraDepreciacion,
  PARAMETROS_VACIOS,
  ParametrosOperativos,
  RedSocialItem,
  ReglaMargenGanancia,
  esMonedaValida,
} from "../types";

/** Acepta jsonb (array) o string JSON y devuelve una lista segura. */
export function parseRedes(raw: unknown): RedSocialItem[] {
  let data: unknown = raw;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(data)) return [];

  return data
    .filter(Boolean)
    .map((r: any, i: number) => {
      const nombre = String(r?.nombre ?? "").toLowerCase();
      return {
        id: String(r?.id ?? `${nombre}_${i}`),
        nombre,
        url: String(r?.url ?? ""),
      };
    })
    .filter((r) => r.nombre);
}

/**
 * Normaliza la personalización de cotización web desde cualquier origen:
 * objeto camelCase (`cotizacionWeb`) o fila cruda de BD (snake_case).
 */
export function normalizarCotizacionWeb(source: any): CotizacionWebValores {
  const cw = source?.cotizacionWeb ?? {};
  const dias = Number(
    cw.diasValidezCotizacion ??
      source?.dias_validez_cotizacion ??
      source?.pdf?.diasValidezCotizacion ??
      15,
  );

  return {
    subtituloHeader: String(
      cw.subtituloHeader ?? source?.subtitulo_cotizacion ?? "",
    ),
    diasValidezCotizacion: dias > 0 ? dias : 15,
    leyendaPiePagina: String(
      cw.leyendaPiePagina ?? source?.leyenda_pie_pagina ?? "",
    ),
    redesSociales: parseRedes(cw.redesSociales ?? source?.redes_sociales),
  };
}

export function mapDbToParametros(
  config: any,
  impresorasDb: any[],
  reglasDb: any[],
): ParametrosOperativos {
  const reglasMargen: ReglaMargenGanancia[] = (reglasDb || []).map((r) => ({
    id: String(r.id ?? ""),
    nombre: String(r.nombre ?? "Sin nombre"),
    porcentaje: Number(r.margen_ganancia_pct ?? 0),
  }));

  const impresoras: ImpresoraDepreciacion[] = (impresorasDb || []).map((i) => ({
    id: String(i.id ?? ""),
    nombre: [i.marca, i.modelo].filter(Boolean).join(" ") || "Impresora 3D",
    costo: Number(i.costo_compra ?? 0),
    horasImpresas: Number(i.horas_uso_total ?? 0),
    vidaUtilHoras: Number(i.vida_util_horas ?? 3000),
    potenciaWatts: Number(i.potencia_watts ?? 150),
    costoMantenimientoHora: Number(i.costo_mantenimiento_hora ?? 0.5),
  }));

  const monedaDb = config?.moneda ?? "BOB";
  const monedaPrincipal = esMonedaValida(monedaDb) ? monedaDb : "BOB";
  const cotizacionWeb = normalizarCotizacionWeb(config);

  const resultado: ParametrosOperativos = {
    id: config?.empresa_id ? String(config.empresa_id) : undefined,
    empresaId: config?.empresa_id ? String(config.empresa_id) : null,
    tarifas: {
      monedaPrincipal,
      tarifaElectricaKwh: Number(config?.costo_kwh ?? 0.8),
      reglasMargen,
    },
    manoObra: {
      sueldoMensual: Number(config?.sueldo_mensual ?? 0),
      tiempoInvertidoMinutos: Number(config?.tiempo_dedicacion_minutos ?? 0),
      costoHora: Number(config?.costo_mano_obra_hora ?? 0),
    },
    impresoras,
    envio: { ...PARAMETROS_VACIOS.envio },
    pdf: {
      ...PARAMETROS_VACIOS.pdf,
      diasValidezCotizacion: cotizacionWeb.diasValidezCotizacion,
    },
    cotizacionWeb,
    respaldo: { ...PARAMETROS_VACIOS.respaldo },
    avanzados: {
      costoOperativoFijoMensual: Number(
        config?.costo_operativo_fijo_mensual ?? 0,
      ),
      tasaFalloDefectoPct: Number(config?.tasa_fallo_defecto_pct ?? 10),
      impuestoPct: Number(config?.impuesto_pct ?? 0),
      margenGananciaDefectoPct: Number(
        config?.margen_ganancia_defecto_pct ?? 30,
      ),
    },
  };

  return resultado;
}

/**
 * Payload para `configuracion_empresa`.
 * Solo incluye columnas que existen en la tabla.
 */
export function mapParametrosToDbConfig(
  empresaId: string,
  parametros: ParametrosOperativos,
) {
  const sueldo = parametros.manoObra?.sueldoMensual ?? 0;
  const horasMes = 160;
  const costoHoraManoObra =
    sueldo > 0
      ? sueldo / horasMes
      : (parametros.costo_mano_obra_hora ??
        parametros.manoObra?.costoHora ??
        0);

  const web = normalizarCotizacionWeb(parametros);

  const redesLimpias = (web.redesSociales ?? []).map((r) => ({
    id: r.id,
    nombre: r.nombre.toLowerCase(),
    url: r.url.trim(),
  }));

  return {
    empresa_id: empresaId,
    moneda: parametros.tarifas?.monedaPrincipal ?? "BOB",
    costo_kwh: parametros.tarifas?.tarifaElectricaKwh ?? 0.8,
    costo_mano_obra_hora: Number(costoHoraManoObra.toFixed(2)),
    horas_laborables_mes: horasMes,
    sueldo_mensual: sueldo,
    tiempo_dedicacion_minutos: parametros.manoObra?.tiempoInvertidoMinutos ?? 0,
    tasa_fallo_defecto_pct: parametros.avanzados?.tasaFalloDefectoPct ?? 10,
    impuesto_pct: parametros.avanzados?.impuestoPct ?? 0,
    margen_ganancia_defecto_pct:
      parametros.avanzados?.margenGananciaDefectoPct ?? 30,
    // Cotización web
    subtitulo_cotizacion: (web.subtituloHeader ?? "").trim(),
    dias_validez_cotizacion: Math.max(
      1,
      Math.round(Number(web.diasValidezCotizacion) || 15),
    ),
    leyenda_pie_pagina: (web.leyendaPiePagina ?? "").trim(),
    redes_sociales: redesLimpias,
    updated_at: new Date().toISOString(),
  };
}

export function mapImpresoraToDb(
  empresaId: string,
  impresora: ImpresoraDepreciacion,
) {
  return {
    empresa_id: empresaId,
    costo_compra: impresora.costo,
    vida_util_horas: impresora.vidaUtilHoras,
    potencia_watts: impresora.potenciaWatts,
    costo_mantenimiento_hora: impresora.costoMantenimientoHora,
  };
}
