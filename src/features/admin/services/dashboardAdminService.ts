// src/features/admin/services/dashboardAdminService.ts
import { supabase } from "../../../../supabase/client";
import { mapEmpresaAdmin } from "../mappers/empresaAdminMapper";
import { mapMetricas } from "../mappers/suscripcionAdminMapper";
import type { EmpresaAdmin, EmpresaAdminRow, MetricasAdmin } from "../types";

export class AdminAccessError extends Error {
  code: string;

  constructor(
    message = "No autorizado para acceder a datos de administración.",
  ) {
    super(message);
    this.name = "AdminAccessError";
    this.code = "P0001";
  }
}

export interface AdminSessionStatus {
  authenticated: boolean;
  isAdmin: boolean;
  userId: string | null;
}

/** Consulta ligera de sesión y rol para que hooks/pantallas eviten llamar al servicio sin permisos. */
export async function getAdminSessionStatus(): Promise<AdminSessionStatus> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return { authenticated: false, isAdmin: false, userId: null };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("rol")
    .eq("id", session.user.id)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  return {
    authenticated: true,
    isAdmin: profile?.rol === "admin",
    userId: session.user.id,
  };
}

async function assertAdminSession(): Promise<void> {
  const status = await getAdminSessionStatus();

  if (!status.authenticated || !status.userId) {
    throw new AdminAccessError(
      "Debes iniciar sesión para consultar datos de administración.",
    );
  }

  if (!status.isAdmin) {
    throw new AdminAccessError(
      "No autorizado: el usuario no tiene rol de administrador.",
    );
  }
}

export async function obtenerMetricas(): Promise<MetricasAdmin> {
  await assertAdminSession();

  const { data, error } = await supabase.rpc("admin_metricas");
  if (error) throw error;
  return mapMetricas(data as Record<string, number | string>);
}

/** Empresas en prueba/activas que vencen en 3 días o menos, las más urgentes primero. */
export async function listarPorVencer(limite = 5): Promise<EmpresaAdmin[]> {
  await assertAdminSession();

  const { data, error } = await supabase
    .from("v_admin_empresas")
    .select("*")
    .in("estado_efectivo", ["prueba", "activa"])
    .lte("dias_restantes", 3)
    .order("vence_at", { ascending: true })
    .limit(limite);

  if (error) throw error;
  return ((data ?? []) as EmpresaAdminRow[]).map(mapEmpresaAdmin);
}
