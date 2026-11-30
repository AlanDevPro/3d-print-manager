// src/features/dashboard/services/dashboardService.ts
import { supabase } from "../../../../supabase/client";
import { CotizacionRow, ImpresoraRow, ProductoCatalogoRow } from "../types";

export class DashboardAccessError extends Error {
  readonly code = "UNAUTHORIZED";
  readonly statusCode = 401;

  constructor(
    message = "Debes iniciar sesión para consultar datos del panel.",
  ) {
    super(message);
    this.name = "DashboardAccessError";
  }
}

export interface ActiveSessionStatus {
  authenticated: boolean;
  userId: string | null;
}

/**
 * Obtiene el estado de sesión actual desde Supabase.
 * Si tu proyecto ya tiene un helper centralizado de sesión/auth,
 * puedes reutilizarlo aquí para mantener una única fuente de verdad.
 */
async function getSessionStatus(): Promise<ActiveSessionStatus> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    return { authenticated: false, userId: null };
  }

  const userId = data.session?.user?.id ?? null;
  return {
    authenticated: Boolean(data.session && userId),
    userId,
  };
}

/**
 * Verifica que exista una sesión autenticada y un `empresaId` válido
 * antes de ejecutar consultas en Supabase.
 */
export async function assertAuthenticatedEmpresaSession(
  empresaId: string,
): Promise<ActiveSessionStatus> {
  const normalizedEmpresaId = empresaId?.trim();

  if (!normalizedEmpresaId) {
    throw new Error("El identificador de empresa (empresaId) es obligatorio.");
  }

  const status = await getSessionStatus();

  if (!status.authenticated || !status.userId) {
    throw new DashboardAccessError(
      "Debes iniciar sesión para consultar datos del panel.",
    );
  }

  return status;
}

/**
 * Calcula el primer día del mes actual en formato YYYY-MM-DD
 * usando la zona horaria local (evita desfases por UTC).
 */
function getInicioMesLocalISO(referencia = new Date()): string {
  const year = referencia.getFullYear();
  const month = String(referencia.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}

export async function fetchImpresoras(
  empresaId: string,
): Promise<ImpresoraRow[]> {
  await assertAuthenticatedEmpresaSession(empresaId);

  const { data, error } = await supabase
    .from("impresoras")
    .select("id, modelo, marca, activa, estado, empresa_id")
    .eq("empresa_id", empresaId)
    .order("modelo", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function fetchCotizacionesPendientes(
  empresaId: string,
  limite = 5,
): Promise<CotizacionRow[]> {
  await assertAuthenticatedEmpresaSession(empresaId);

  const safeLimit = Math.max(1, Math.min(limite, 100));

  const { data, error } = await supabase
    .from("cotizaciones")
    .select(
      "id, codigo_cotizacion, cliente_nombre, precio_final, estado, created_at, empresa_id",
    )
    .eq("empresa_id", empresaId)
    .eq("estado", "pendiente")
    .order("created_at", { ascending: true })
    .limit(safeLimit);

  if (error) throw error;
  return data ?? [];
}

export async function fetchIngresosDelMes(
  empresaId: string,
): Promise<{ total: number; cantidad: number }> {
  await assertAuthenticatedEmpresaSession(empresaId);

  const inicioMes = getInicioMesLocalISO();

  const { data, error } = await supabase
    .from("ingresos")
    .select("monto, fecha")
    .eq("empresa_id", empresaId)
    .gte("fecha", inicioMes);

  if (error) throw error;

  const rows = data ?? [];
  const total = rows.reduce((acc, item) => acc + Number(item.monto ?? 0), 0);

  return {
    total,
    cantidad: rows.length,
  };
}

export async function fetchCatalogoProductos(
  empresaId: string,
  limite = 8,
): Promise<ProductoCatalogoRow[]> {
  await assertAuthenticatedEmpresaSession(empresaId);

  const safeLimit = Math.max(1, Math.min(limite, 100));

  const { data, error } = await supabase
    .from("catalogo_productos")
    .select(
      `
      id,
      nombre,
      categoria,
      descripcion,
      precio_referencia,
      tiempo_impresion_horas,
      peso_gramos,
      imagen_url,
      stock_terminado,
      umbral_stock_bajo,
      activo,
      empresa_id
      `,
    )
    .eq("empresa_id", empresaId)
    .eq("activo", true)
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error) throw error;
  return data ?? [];
}
