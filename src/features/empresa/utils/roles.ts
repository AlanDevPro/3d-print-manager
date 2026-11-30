// src/features/empresa/utils/roles.ts
export const ROLES_STAFF_EMPRESA = ["propietario", "empleado"] as const;
export type RolStaffEmpresa = (typeof ROLES_STAFF_EMPRESA)[number];

export function esRolStaffEmpresa(
  rol: string | null | undefined,
): rol is RolStaffEmpresa {
  return Boolean(rol && ROLES_STAFF_EMPRESA.includes(rol as RolStaffEmpresa));
}
