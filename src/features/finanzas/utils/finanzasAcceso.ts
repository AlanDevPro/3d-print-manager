// src/features/finanzas/utils/finanzasAcceso.ts
import { RolEmpresa } from "../types";

export type { RolEmpresa };

const ROLES_STAFF_FINANZAS: readonly string[] = ["propietario", "empleado"];

export function puedeVerFinanzas(
  rol: RolEmpresa | string | null | undefined,
): boolean {
  if (!rol) return false;
  return ROLES_STAFF_FINANZAS.includes(String(rol).toLowerCase());
}

export function puedeGestionarFinanzas(
  rol: RolEmpresa | string | null | undefined,
  empresaId?: string | null,
): boolean {
  if (empresaId !== undefined && !empresaId) return false;
  return puedeVerFinanzas(rol);
}
