import { supabase } from "../../../../supabase/client";
import {
  mapDbToParametros,
  mapImpresoraToDb,
  mapParametrosToDbConfig,
  parseRedes,
} from "../mappers/parametrosMapper";
import {
  ImpresoraDepreciacion,
  PARAMETROS_VACIOS,
  ParametrosOperativos,
  ReglaMargenGanancia,
  VoucherCotizacionWeb,
  VoucherRedSocial,
} from "../types";
import { normalizarUrlRed } from "../utils/redesSocialesUtils";

/** Arma el snapshot de personalización que se publica dentro del voucher. */
function construirCotizacionWebVoucher(
  cfg: any,
  empresa: any,
): VoucherCotizacionWeb {
  const dias = Math.max(
    1,
    Math.round(Number(cfg?.dias_validez_cotizacion) || 15),
  );
  const emision = new Date();
  const validaHasta = new Date(emision);
  validaHasta.setDate(validaHasta.getDate() + dias);

  let redes: VoucherRedSocial[] = parseRedes(cfg?.redes_sociales)
    .map((r) => ({
      nombre: r.nombre,
      url: normalizarUrlRed(r.nombre, r.url),
    }))
    .filter((r) => r.url);

  // Respaldo: si no configuró redes, se usan las de la ficha de la empresa.
  if (redes.length === 0) {
    const respaldo: VoucherRedSocial[] = [
      {
        nombre: "whatsapp",
        url: normalizarUrlRed("whatsapp", empresa?.whatsapp ?? ""),
      },
      {
        nombre: "instagram",
        url: normalizarUrlRed("instagram", empresa?.instagram ?? ""),
      },
      {
        nombre: "facebook",
        url: normalizarUrlRed("facebook", empresa?.facebook ?? ""),
      },
    ];
    redes = respaldo.filter((r) => r.url);
  }

  return {
    subtituloHeader: String(cfg?.subtitulo_cotizacion ?? ""),
    diasValidez: dias,
    fechaEmision: emision.toISOString(),
    validaHasta: validaHasta.toISOString(),
    leyendaPiePagina: String(cfg?.leyenda_pie_pagina ?? ""),
    redesSociales: redes,
    qrPagoUrl: cfg?.qr_pago_url ?? null,
    qrPagoTitular: cfg?.qr_pago_titular ?? null,
    garantia: empresa?.garantia ?? null,
    sitioWeb: empresa?.sitio_web ?? null,
    ubicacionUrl: empresa?.ubicacion_url ?? null,
  };
}

export const parametrosService = {
  async getParametros(empresaId: string): Promise<ParametrosOperativos> {
    if (!empresaId) {
      console.error("❌ parametrosService.getParametros: empresaId vacío.");
    }

    const [configRes, impresorasRes, reglasRes] = await Promise.all([
      supabase
        .from("configuracion_empresa")
        .select("*")
        .eq("empresa_id", empresaId)
        .maybeSingle(),
      supabase
        .from("impresoras")
        .select("*")
        .eq("empresa_id", empresaId)
        .eq("activa", true),
      supabase
        .from("reglas_margen_ganancia")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("nombre", { ascending: true }),
    ]);

    if (configRes.error)
      console.error("❌ configuracion_empresa:", configRes.error);
    if (impresorasRes.error)
      console.error("❌ impresoras:", impresorasRes.error);
    if (reglasRes.error)
      console.error("❌ reglas_margen_ganancia:", reglasRes.error);

    const impresorasData = impresorasRes.data || [];
    const reglasData = reglasRes.data || [];

    if (
      !configRes.data &&
      impresorasData.length === 0 &&
      reglasData.length === 0
    ) {
      return { ...PARAMETROS_VACIOS, empresaId };
    }

    return mapDbToParametros(configRes.data, impresorasData, reglasData);
  },

  async saveConfiguracion(empresaId: string, parametros: ParametrosOperativos) {
    const dbPayload = mapParametrosToDbConfig(empresaId, parametros);

    const { error } = await supabase
      .from("configuracion_empresa")
      .upsert(dbPayload, { onConflict: "empresa_id" });

    if (error) throw error;
  },

  /**
   * Lee la personalización vigente + datos de la empresa y devuelve el
   * snapshot que se incrusta en `cotizaciones.voucher_data.cotizacionWeb`.
   */
  async getCotizacionWebVoucher(
    empresaId: string,
  ): Promise<VoucherCotizacionWeb> {
    const [cfgRes, empresaRes] = await Promise.all([
      supabase
        .from("configuracion_empresa")
        .select(
          "subtitulo_cotizacion, dias_validez_cotizacion, leyenda_pie_pagina, redes_sociales, qr_pago_url, qr_pago_titular",
        )
        .eq("empresa_id", empresaId)
        .maybeSingle(),
      supabase
        .from("empresas")
        .select(
          "whatsapp, instagram, facebook, sitio_web, garantia, ubicacion_url",
        )
        .eq("id", empresaId)
        .maybeSingle(),
    ]);

    if (cfgRes.error) throw cfgRes.error;
    if (empresaRes.error) throw empresaRes.error;

    return construirCotizacionWebVoucher(cfgRes.data, empresaRes.data);
  },

  async saveImpresora(empresaId: string, impresora: ImpresoraDepreciacion) {
    const payload = mapImpresoraToDb(empresaId, impresora);
    const { data, error } = await supabase
      .from("impresoras")
      .update(payload)
      .eq("id", impresora.id)
      .eq("empresa_id", empresaId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async addReglaMargen(
    empresaId: string,
    regla: Omit<ReglaMargenGanancia, "id">,
  ): Promise<ReglaMargenGanancia> {
    const { data, error } = await supabase
      .from("reglas_margen_ganancia")
      .insert({
        empresa_id: empresaId,
        nombre: regla.nombre,
        margen_ganancia_pct: regla.porcentaje,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: String(data.id),
      nombre: String(data.nombre),
      porcentaje: Number(data.margen_ganancia_pct),
    };
  },

  async updateReglaMargen(
    reglaId: string,
    regla: Partial<Omit<ReglaMargenGanancia, "id">>,
  ): Promise<ReglaMargenGanancia> {
    const updatePayload: Record<string, any> = {};
    if (regla.nombre !== undefined) updatePayload.nombre = regla.nombre;
    if (regla.porcentaje !== undefined)
      updatePayload.margen_ganancia_pct = regla.porcentaje;

    const { data, error } = await supabase
      .from("reglas_margen_ganancia")
      .update(updatePayload)
      .eq("id", reglaId)
      .select()
      .single();

    if (error) throw error;

    return {
      id: String(data.id),
      nombre: String(data.nombre),
      porcentaje: Number(data.margen_ganancia_pct),
    };
  },

  async deleteReglaMargen(reglaId: string): Promise<void> {
    const { error } = await supabase
      .from("reglas_margen_ganancia")
      .delete()
      .eq("id", reglaId);

    if (error) throw error;
  },
};
