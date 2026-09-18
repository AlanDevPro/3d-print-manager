--src/services/supabase/migrations/2026xxxx_notificaciones.sql
-- ==========================================
-- TABLA DE NOTIFICACIONES
-- ==========================================
create table if not exists public.notificaciones (
id uuid primary key default gen_random_uuid(),
empresa_id uuid not null references public.empresas(id) on delete cascade,
pedido_id uuid references public.pedidos(id) on delete set null,
tipo text not null check (tipo in (
'comprobante_subido',
'pago_verificado',
'ingreso_anticipo',
'ingreso_pago_final',
'egreso_perdida_material',
'impresion_completada',
'impresion_fallida',
'pedido_listo',
'pedido_entregado'
)),
titulo text not null,
cuerpo text not null,
data jsonb not null default '{}'::jsonb,
leida boolean not null default false,
created_at timestamptz not null default now()
);

create index if not exists idx_notificaciones_empresa
on public.notificaciones (empresa_id, created_at desc);

alter table public.notificaciones enable row level security;

-- Solo miembros de la empresa ven sus notificaciones
create policy "Miembros ven notificaciones de su empresa"
on public.notificaciones for select
using (
empresa_id in (
select empresa_id from public.empresa_miembros
where user_id = auth.uid() and estado = 'activo'
)
);

create policy "Miembros actualizan (marcar leida) sus notificaciones"
on public.notificaciones for update
using (
empresa_id in (
select empresa_id from public.empresa_miembros
where user_id = auth.uid() and estado = 'activo'
)
);

-- ==========================================
-- FUNCIÓN HELPER PARA INSERTAR NOTIFICACIONES
-- ==========================================
create or replace function public.crear_notificacion(
p_empresa_id uuid,
p_pedido_id uuid,
p_tipo text,
p_titulo text,
p_cuerpo text,
p_data jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
as $$
begin
insert into public.notificaciones (empresa_id, pedido_id, tipo, titulo, cuerpo, data)
values (p_empresa_id, p_pedido_id, p_tipo, p_titulo, p_cuerpo, p_data);
end;

$$
;

-- ==========================================
-- TRIGGER: comprobante subido por el cliente
-- ==========================================
create or replace function public.trg_comprobante_subido()
returns trigger language plpgsql as
$$

declare
v_empresa_id uuid;
v_codigo int;
begin
if new.comprobante_url is not null and (old.comprobante_url is null) then
select empresa_id, codigo_pedido into v_empresa_id, v_codigo
from public.pedidos where id = new.pedido_id;

    perform public.crear_notificacion(
      v_empresa_id, new.pedido_id, 'comprobante_subido',
      'Nuevo comprobante recibido',
      format('El cliente subió el comprobante del pedido #%s.', v_codigo),
      jsonb_build_object('pedido_id', new.pedido_id, 'metodo', new.metodo)
    );

end if;
return new;
end;

$$
;

drop trigger if exists on_comprobante_subido on public.pedido_pagos;
create trigger on_comprobante_subido
  after update of comprobante_url on public.pedido_pagos
  for each row execute function public.trg_comprobante_subido();

-- ==========================================
-- TRIGGER: pago verificado / ingreso registrado
-- ==========================================
create or replace function public.trg_pago_verificado()
returns trigger language plpgsql as
$$

declare
v_empresa_id uuid;
v_codigo int;
v_tipo_notif text;
v_titulo text;
begin
if new.verificado = true and (old.verificado is distinct from true) then
select empresa_id, codigo_pedido into v_empresa_id, v_codigo
from public.pedidos where id = new.pedido_id;

    v_tipo_notif := case when new.tipo = 'pago_final'
                         then 'ingreso_pago_final' else 'ingreso_anticipo' end;
    v_titulo := case when new.tipo = 'pago_final'
                      then 'Pago final cobrado' else 'Anticipo verificado' end;

    perform public.crear_notificacion(
      v_empresa_id, new.pedido_id, v_tipo_notif,
      v_titulo,
      format('Pedido #%s: se registró un ingreso de %s (%s).', v_codigo, new.monto, new.metodo),
      jsonb_build_object('monto', new.monto, 'metodo', new.metodo, 'tipo', new.tipo)
    );

end if;
return new;
end;

$$
;

drop trigger if exists on_pago_verificado on public.pedido_pagos;
create trigger on_pago_verificado
  after update of verificado on public.pedido_pagos
  for each row execute function public.trg_pago_verificado();

-- ==========================================
-- TRIGGER: egreso registrado (pérdida de material, etc.)
-- ==========================================
create or replace function public.trg_egreso_registrado()
returns trigger language plpgsql as
$$

begin
perform public.crear_notificacion(
new.empresa_id, null, 'egreso_perdida_material',
'Egreso registrado',
format('%s: -%s (%s)', coalesce(new.concepto, new.categoria), new.monto, new.metodo),
jsonb_build_object('categoria', new.categoria, 'monto', new.monto)
);
return new;
end;

$$
;

drop trigger if exists on_egreso_registrado on public.egresos;
create trigger on_egreso_registrado
  after insert on public.egresos
  for each row execute function public.trg_egreso_registrado();

-- ==========================================
-- TRIGGER: impresión completada / fallida
-- ==========================================
create or replace function public.trg_resultado_impresion()
returns trigger language plpgsql as
$$

declare
v_empresa_id uuid;
v_codigo int;
begin
if new.resultado in ('completado', 'fallido')
and old.resultado is distinct from new.resultado then

    select empresa_id, codigo_pedido into v_empresa_id, v_codigo
    from public.pedidos where id = new.pedido_id;

    if new.resultado = 'completado' then
      perform public.crear_notificacion(
        v_empresa_id, new.pedido_id, 'impresion_completada',
        'Impresión terminada',
        format('El pedido #%s terminó de imprimirse correctamente.', v_codigo),
        jsonb_build_object('gramos', new.gramos_reales, 'horas', new.horas_reales)
      );
    else
      perform public.crear_notificacion(
        v_empresa_id, new.pedido_id, 'impresion_fallida',
        'Impresión fallida',
        format('El pedido #%s tuvo un fallo de impresión.', v_codigo),
        jsonb_build_object('gramos_perdidos', new.gramos_reales, 'horas_perdidas', new.horas_reales)
      );
    end if;

end if;
return new;
end;

$$
;

drop trigger if exists on_resultado_impresion on public.pedido_impresion_intentos;
create trigger on_resultado_impresion
  after update of resultado on public.pedido_impresion_intentos
  for each row execute function public.trg_resultado_impresion();

-- ==========================================
-- TRIGGER: pedido listo / entregado
-- ==========================================
create or replace function public.trg_estado_pedido()
returns trigger language plpgsql as
$$

begin
if new.estado = 'listo' and old.estado is distinct from 'listo' then
perform public.crear_notificacion(
new.empresa_id, new.id, 'pedido_listo',
'Pedido listo para entrega',
format('El pedido #%s ya está listo para entregar.', new.codigo_pedido)
);
elsif new.estado = 'entregado' and old.estado is distinct from 'entregado' then
perform public.crear_notificacion(
new.empresa_id, new.id, 'pedido_entregado',
'Pedido entregado',
format('El pedido #%s fue entregado y cerrado.', new.codigo_pedido)
);
end if;
return new;
end;

$$
;

drop trigger if exists on_estado_pedido on public.pedidos;
create trigger on_estado_pedido
  after update of estado on public.pedidos
  for each row execute function public.trg_estado_pedido();
$$
