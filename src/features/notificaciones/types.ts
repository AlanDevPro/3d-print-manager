export type TipoNotificacion =
  | "comprobante_subido"
  | "pago_verificado"
  | "ingreso_anticipo"
  | "ingreso_pago_final"
  | "egreso_perdida_material"
  | "impresion_completada"
  | "impresion_fallida"
  | "pedido_listo"
  | "pedido_entregado";

export interface Notificacion {
  id: string;
  empresaId: string;
  pedidoId: string | null;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string;
  data: Record<string, any>;
  leida: boolean;
  createdAt: string;
}

export interface NotificacionRow {
  id: string;
  empresa_id: string;
  pedido_id: string | null;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string;
  data: Record<string, any>;
  leida: boolean;
  created_at: string;
}
