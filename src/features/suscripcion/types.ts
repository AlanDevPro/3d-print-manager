// src/features/suscripcion/types.ts
export type EstadoAcceso =
  | "admin" | "prueba" | "activa" | "vencida" | "suspendida" | "cancelada"
  | "cuenta_bloqueada" | "sin_empresa" | "sin_suscripcion" | "sin_perfil";

/** Respuesta cruda del RPC mi_estado_acceso() */
export interface AccesoRow {
  tiene_acceso: boolean;
  estado: EstadoAcceso;
  empresa_id?: string | null;
  plan?: string | null;
  periodo?: "prueba" | "semanal" | "mensual" | null;
  vence_at?: string | null;
  dias_restantes?: number | null;
  es_prueba?: boolean;
  motivo?: string | null;
}

export interface AccesoEmpresa {
  tieneAcceso: boolean;
  estado: EstadoAcceso;
  empresaId: string | null;
  plan: string | null;
  venceEn: string | null;
  diasRestantes: number | null;
  esPrueba: boolean;
  motivo: string;
}
