//src/features/empresa/mappers/empresaMapper.ts
import type { Empresa } from "@/types/database";
import { EMPRESA_VACIA, type EmpresaInfo } from "../types";

export function mapDbToEmpresa(db: Empresa | null): EmpresaInfo {
  if (!db) return EMPRESA_VACIA;
  const raw = db as unknown as Record<string, unknown>;
  const ubicacionUrl =
    typeof raw.ubicacion_url === "string" ? raw.ubicacion_url : null;

  return {
    id: db.id,
    logoUrl: db.logo_url,
    nombreComercial: db.nombre_comercial ?? EMPRESA_VACIA.nombreComercial,
    nit: db.nit ?? "",
    razonSocial: db.razon_social ?? "",
    direccionFiscal: db.direccion_fiscal ?? "",
    ciudad: db.ciudad ?? EMPRESA_VACIA.ciudad,
    ubicacionUrl,
    whatsapp: db.whatsapp ?? EMPRESA_VACIA.whatsapp,
    instagram: db.instagram ?? EMPRESA_VACIA.instagram,
    facebook: db.facebook ?? "",
    sitioWeb: db.sitio_web ?? "",
    garantia: db.garantia ?? "",
    esSingleton: Boolean(db.es_singleton),
  };
}

export function mapEmpresaToDb(
  userId: string | null,
  info: EmpresaInfo,
): Partial<Empresa> & Record<string, unknown> {
  return {
    // creado_por solo se asigna al crear el registro, nunca al actualizar
    ...(info.id ? { id: info.id } : { creado_por: userId ?? undefined }),
    logo_url: info.logoUrl,
    nombre_comercial: info.nombreComercial,
    nit: info.nit,
    razon_social: info.razonSocial,
    direccion_fiscal: info.direccionFiscal,
    ciudad: info.ciudad,
    ubicacion_url: info.ubicacionUrl,
    whatsapp: info.whatsapp,
    instagram: info.instagram,
    facebook: info.facebook,
    sitio_web: info.sitioWeb,
    garantia: info.garantia,
    es_singleton: Boolean(info.esSingleton ?? false),
    updated_at: new Date().toISOString(),
  };
}
