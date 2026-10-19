import type { Empresa } from "@/types/database";
import { EMPRESA_VACIA, type EmpresaInfo } from "../types";

export function mapDbToEmpresa(db: Empresa | null): EmpresaInfo {
  if (!db) return EMPRESA_VACIA;
  return {
    id: db.id,
    logoUrl: db.logo_url,
    nombreComercial: db.nombre_comercial ?? EMPRESA_VACIA.nombreComercial,
    nit: db.nit ?? "",
    razonSocial: db.razon_social ?? "",
    direccionFiscal: db.direccion_fiscal ?? "",
    ciudad: db.ciudad ?? EMPRESA_VACIA.ciudad,
    ubicacionUrl: db.ubicacion_url ?? null,
    whatsapp: db.whatsapp ?? EMPRESA_VACIA.whatsapp,
    instagram: db.instagram ?? EMPRESA_VACIA.instagram,
    facebook: db.facebook ?? "",
    sitioWeb: db.sitio_web ?? "",
    garantia: db.garantia ?? "",
  };
}

export function mapEmpresaToDb(
  userId: string | null,
  info: EmpresaInfo,
): Partial<Empresa> & { es_singleton: boolean } {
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
    es_singleton: true,
    updated_at: new Date().toISOString(),
  };
}
