-- =====================================================================
-- ADMIN SaaS: planes, suscripciones, pagos, auditoría y control de acceso
-- Ejecutar en Supabase > SQL Editor (una sola vez).
-- Requiere: profiles.rol_plataforma ('admin' | 'propietario' | 'cliente')
-- =====================================================================

-- 0. Helpers --------------------------------------------------------
create or replace function public.es_admin_plataforma()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rol_plataforma = 'admin');
$$;

create or replace function public.es_miembro_empresa(p_empresa_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.empresas e where e.id = p_empresa_id and e.creado_por = auth.uid())
      or exists (select 1 from public.empresa_miembros m where m.empresa_id = p_empresa_id and m.user_id = auth.uid());
$$;

-- 1. Columnas nuevas ------------------------------------------------
alter table public.profiles
  add column if not exists activo boolean not null default true,
  add column if not exists motivo_bloqueo text,
  add column if not exists ultimo_acceso_at timestamptz;

-- 2. Tablas ---------------------------------------------------------
create table if not exists public.planes (
  id            uuid primary key default gen_random_uuid(),
  codigo        text not null unique,
  nombre        text not null,
  periodo       text not null check (periodo in ('prueba','semanal','mensual')),
  duracion_dias integer not null check (duracion_dias > 0),
  precio        numeric(12,2) not null default 0 check (precio >= 0),
  moneda        text not null default 'BOB',
  max_miembros  integer,
  activo        boolean not null default true,
  orden         integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Los precios arrancan en 0: edítalos desde la app (Más > Planes).
insert into public.planes (codigo, nombre, periodo, duracion_dias, precio, orden) values
  ('prueba',  'Prueba gratuita', 'prueba',  7, 0, 0),
  ('semanal', 'Plan semanal',    'semanal', 7, 0, 1),
  ('mensual', 'Plan mensual',    'mensual', 30, 0, 2)
on conflict (codigo) do nothing;

create table if not exists public.suscripciones (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null unique references public.empresas(id) on delete cascade,
  plan_id           uuid not null references public.planes(id),
  estado            text not null default 'prueba'
                    check (estado in ('prueba','activa','vencida','suspendida','cancelada')),
  inicio_at         timestamptz not null default now(),
  vence_at          timestamptz not null,
  prueba_usada      boolean not null default false,
  motivo_suspension text,
  notas             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists suscripciones_vence_idx on public.suscripciones (vence_at);
create index if not exists suscripciones_estado_idx on public.suscripciones (estado);

create table if not exists public.pagos_suscripcion (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references public.empresas(id) on delete cascade,
  plan_id         uuid not null references public.planes(id),
  monto           numeric(12,2) not null check (monto >= 0),
  moneda          text not null default 'BOB',
  metodo          text not null default 'qr' check (metodo in ('qr','transferencia','efectivo','otro')),
  referencia      text,
  comprobante_url text,
  estado          text not null default 'pendiente' check (estado in ('pendiente','confirmado','rechazado')),
  motivo_rechazo  text,
  periodo_desde   timestamptz,
  periodo_hasta   timestamptz,
  registrado_por  uuid references public.profiles(id),
  confirmado_por  uuid references public.profiles(id),
  confirmado_at   timestamptz,
  notas           text,
  created_at      timestamptz not null default now()
);
create index if not exists pagos_susc_empresa_idx on public.pagos_suscripcion (empresa_id, created_at desc);
create index if not exists pagos_susc_estado_idx on public.pagos_suscripcion (estado);

create table if not exists public.admin_audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles(id) on delete set null,
  accion      text not null,
  entidad     text not null,
  entidad_id  uuid,
  detalle     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_created_idx on public.admin_audit_log (created_at desc);

-- 3. RLS ------------------------------------------------------------
alter table public.planes            enable row level security;
alter table public.suscripciones     enable row level security;
alter table public.pagos_suscripcion enable row level security;
alter table public.admin_audit_log   enable row level security;

drop policy if exists planes_select on public.planes;
create policy planes_select on public.planes for select to authenticated using (true);
drop policy if exists planes_admin on public.planes;
create policy planes_admin on public.planes for all to authenticated
  using (public.es_admin_plataforma()) with check (public.es_admin_plataforma());

drop policy if exists susc_admin on public.suscripciones;
create policy susc_admin on public.suscripciones for all to authenticated
  using (public.es_admin_plataforma()) with check (public.es_admin_plataforma());
drop policy if exists susc_miembro on public.suscripciones;
create policy susc_miembro on public.suscripciones for select to authenticated
  using (public.es_miembro_empresa(empresa_id));

drop policy if exists pagos_admin on public.pagos_suscripcion;
create policy pagos_admin on public.pagos_suscripcion for all to authenticated
  using (public.es_admin_plataforma()) with check (public.es_admin_plataforma());
drop policy if exists pagos_miembro on public.pagos_suscripcion;
create policy pagos_miembro on public.pagos_suscripcion for select to authenticated
  using (public.es_miembro_empresa(empresa_id));

drop policy if exists audit_admin on public.admin_audit_log;
create policy audit_admin on public.admin_audit_log for select to authenticated
  using (public.es_admin_plataforma());

-- El admin debe poder LEER las tablas base que alimentan las vistas
drop policy if exists empresas_admin_select on public.empresas;
create policy empresas_admin_select on public.empresas for select to authenticated using (public.es_admin_plataforma());
drop policy if exists profiles_admin_select on public.profiles;
create policy profiles_admin_select on public.profiles for select to authenticated using (public.es_admin_plataforma());
drop policy if exists miembros_admin_select on public.empresa_miembros;
create policy miembros_admin_select on public.empresa_miembros for select to authenticated using (public.es_admin_plataforma());
drop policy if exists solicitudes_admin_select on public.solicitudes_propietario;
create policy solicitudes_admin_select on public.solicitudes_propietario for select to authenticated using (public.es_admin_plataforma());

-- 4. Funciones internas --------------------------------------------
create or replace function public._audit(p_accion text, p_entidad text, p_entidad_id uuid, p_detalle jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.admin_audit_log (actor_id, accion, entidad, entidad_id, detalle)
  values (auth.uid(), p_accion, p_entidad, p_entidad_id, coalesce(p_detalle, '{}'::jsonb));
$$;

create or replace function public._iniciar_prueba(p_empresa_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_plan public.planes;
begin
  select * into v_plan from public.planes where codigo = 'prueba';
  if not found then return; end if;
  insert into public.suscripciones (empresa_id, plan_id, estado, inicio_at, vence_at, prueba_usada)
  values (p_empresa_id, v_plan.id, 'prueba', now(), now() + make_interval(days => v_plan.duracion_dias), true)
  on conflict (empresa_id) do nothing;
end $$;

-- Cada empresa nueva (por ej. la que crea el propietario aprobado) nace con 7 días gratis
create or replace function public.trg_empresa_prueba()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public._iniciar_prueba(new.id);
  return new;
end $$;

drop trigger if exists empresas_prueba_inicial on public.empresas;
create trigger empresas_prueba_inicial after insert on public.empresas
  for each row execute function public.trg_empresa_prueba();

-- Backfill: empresas existentes sin suscripción reciben 7 días de prueba desde hoy
insert into public.suscripciones (empresa_id, plan_id, estado, inicio_at, vence_at, prueba_usada)
select e.id, p.id, 'prueba', now(), now() + make_interval(days => p.duracion_dias), true
from public.empresas e cross join (select * from public.planes where codigo = 'prueba') p
where not exists (select 1 from public.suscripciones s where s.empresa_id = e.id);

create or replace function public._aplicar_pago(p_pago_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pago  public.pagos_suscripcion;
  v_plan  public.planes;
  v_sus   public.suscripciones;
  v_desde timestamptz;
  v_hasta timestamptz;
begin
  select * into v_pago from public.pagos_suscripcion where id = p_pago_id for update;
  if not found or v_pago.estado <> 'pendiente' then raise exception 'Pago no disponible para confirmar'; end if;
  select * into v_plan from public.planes where id = v_pago.plan_id;
  select * into v_sus from public.suscripciones where empresa_id = v_pago.empresa_id for update;

  if not found or v_sus.estado = 'prueba' then v_desde := now();
  else v_desde := greatest(now(), v_sus.vence_at); end if;
  v_hasta := v_desde + make_interval(days => v_plan.duracion_dias);

  update public.pagos_suscripcion
     set estado = 'confirmado', periodo_desde = v_desde, periodo_hasta = v_hasta,
         confirmado_por = auth.uid(), confirmado_at = now()
   where id = p_pago_id;

  insert into public.suscripciones (empresa_id, plan_id, estado, inicio_at, vence_at, prueba_usada)
  values (v_pago.empresa_id, v_pago.plan_id, 'activa', v_desde, v_hasta, true)
  on conflict (empresa_id) do update set
    plan_id    = excluded.plan_id,
    vence_at   = excluded.vence_at,
    estado     = case when public.suscripciones.estado = 'suspendida' then 'suspendida' else 'activa' end,
    inicio_at  = case when public.suscripciones.estado in ('prueba','vencida') then excluded.inicio_at
                      else public.suscripciones.inicio_at end,
    updated_at = now();

  perform public._audit('pago_confirmado', 'pago', p_pago_id,
    jsonb_build_object('empresa_id', v_pago.empresa_id, 'plan', v_plan.codigo, 'monto', v_pago.monto, 'hasta', v_hasta));
end $$;

revoke all on function public._audit(text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public._iniciar_prueba(uuid) from public, anon, authenticated;
revoke all on function public._aplicar_pago(uuid) from public, anon, authenticated;

-- 5. RPC del administrador -----------------------------------------
create or replace function public.aprobar_solicitud_admin(p_solicitud_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  perform public.aprobar_solicitud_propietario(p_solicitud_id);  -- RPC existente (crea propietario/empresa)
  perform public._audit('solicitud_aprobada', 'solicitud', p_solicitud_id);
end $$;

create or replace function public.rechazar_solicitud_admin(p_solicitud_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  perform public.rechazar_solicitud_propietario(p_solicitud_id, p_motivo);  -- RPC existente
  perform public._audit('solicitud_rechazada', 'solicitud', p_solicitud_id, jsonb_build_object('motivo', p_motivo));
end $$;

create or replace function public.registrar_pago_suscripcion(
  p_empresa_id uuid, p_plan_id uuid, p_monto numeric default null,
  p_metodo text default 'qr', p_referencia text default null, p_notas text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_plan public.planes; v_id uuid;
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  select * into v_plan from public.planes where id = p_plan_id and periodo <> 'prueba' and activo;
  if not found then raise exception 'Plan inválido'; end if;
  insert into public.pagos_suscripcion (empresa_id, plan_id, monto, moneda, metodo, referencia, notas, registrado_por)
  values (p_empresa_id, p_plan_id, coalesce(p_monto, v_plan.precio), v_plan.moneda, p_metodo, p_referencia, p_notas, auth.uid())
  returning id into v_id;
  perform public._aplicar_pago(v_id);
  return v_id;
end $$;

create or replace function public.confirmar_pago_suscripcion(p_pago_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  perform public._aplicar_pago(p_pago_id);
end $$;

create or replace function public.rechazar_pago_suscripcion(p_pago_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  update public.pagos_suscripcion set estado = 'rechazado', motivo_rechazo = p_motivo,
         confirmado_por = auth.uid(), confirmado_at = now()
   where id = p_pago_id and estado = 'pendiente';
  if not found then raise exception 'Pago no disponible'; end if;
  perform public._audit('pago_rechazado', 'pago', p_pago_id, jsonb_build_object('motivo', p_motivo));
end $$;

create or replace function public.suspender_empresa(p_empresa_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  update public.suscripciones set estado = 'suspendida', motivo_suspension = p_motivo, updated_at = now()
   where empresa_id = p_empresa_id;
  if not found then raise exception 'La empresa no tiene suscripción'; end if;
  perform public._audit('empresa_suspendida', 'empresa', p_empresa_id, jsonb_build_object('motivo', p_motivo));
end $$;

create or replace function public.reactivar_empresa(p_empresa_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  update public.suscripciones s set
    estado = case when s.vence_at <= now() then 'vencida'
                  when (select pl.periodo from public.planes pl where pl.id = s.plan_id) = 'prueba' then 'prueba'
                  else 'activa' end,
    motivo_suspension = null, updated_at = now()
   where s.empresa_id = p_empresa_id and s.estado in ('suspendida','cancelada');
  perform public._audit('empresa_reactivada', 'empresa', p_empresa_id);
end $$;

create or replace function public.extender_suscripcion(p_empresa_id uuid, p_dias integer, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  if p_dias is null or p_dias < 1 or p_dias > 365 then raise exception 'Días inválidos (1-365)'; end if;
  update public.suscripciones s set
    vence_at = greatest(now(), s.vence_at) + make_interval(days => p_dias),
    estado = case when s.estado = 'vencida'
                  then (case when (select pl.periodo from public.planes pl where pl.id = s.plan_id) = 'prueba'
                             then 'prueba' else 'activa' end)
                  else s.estado end,
    updated_at = now()
   where s.empresa_id = p_empresa_id;
  if not found then raise exception 'La empresa no tiene suscripción'; end if;
  perform public._audit('suscripcion_extendida', 'empresa', p_empresa_id,
    jsonb_build_object('dias', p_dias, 'motivo', p_motivo));
end $$;

create or replace function public.admin_set_usuario_activo(p_user_id uuid, p_activo boolean, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  if p_user_id = auth.uid() then raise exception 'No puedes bloquear tu propia cuenta'; end if;
  update public.profiles set activo = p_activo,
         motivo_bloqueo = case when p_activo then null else p_motivo end, updated_at = now()
   where id = p_user_id;
  perform public._audit(case when p_activo then 'usuario_activado' else 'usuario_bloqueado' end,
    'usuario', p_user_id, jsonb_build_object('motivo', p_motivo));
end $$;

create or replace function public.expirar_suscripciones()
returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  update public.suscripciones set estado = 'vencida', updated_at = now()
   where estado in ('prueba','activa') and vence_at <= now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;
-- Opcional (pg_cron): select cron.schedule('expirar-suscripciones','*/15 * * * *','select public.expirar_suscripciones()');
-- No es obligatorio: mi_estado_acceso() y las vistas calculan el vencimiento en tiempo real.

-- 6. RPC del propietario / empleado --------------------------------
create or replace function public.reportar_pago_suscripcion(
  p_plan_id uuid, p_monto numeric, p_referencia text default null, p_comprobante_url text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_empresa uuid; v_plan public.planes; v_id uuid;
begin
  select id into v_empresa from public.empresas where creado_por = auth.uid() limit 1;
  if v_empresa is null then raise exception 'Solo el propietario puede reportar pagos'; end if;
  select * into v_plan from public.planes where id = p_plan_id and periodo <> 'prueba' and activo;
  if not found then raise exception 'Plan inválido'; end if;
  insert into public.pagos_suscripcion (empresa_id, plan_id, monto, moneda, metodo, referencia, comprobante_url, registrado_por)
  values (v_empresa, p_plan_id, coalesce(p_monto, v_plan.precio), v_plan.moneda, 'qr', p_referencia, p_comprobante_url, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.mi_estado_acceso()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_perfil  public.profiles;
  v_empresa uuid;
  v_sus     public.suscripciones;
  v_plan    public.planes;
  v_estado  text;
  v_dias    integer;
  v_acceso  boolean;
begin
  select * into v_perfil from public.profiles where id = auth.uid();
  if not found then return jsonb_build_object('tiene_acceso', false, 'estado', 'sin_perfil'); end if;

  update public.profiles set ultimo_acceso_at = now()
   where id = auth.uid() and (ultimo_acceso_at is null or ultimo_acceso_at < now() - interval '10 minutes');

  if v_perfil.rol_plataforma = 'admin' then
    return jsonb_build_object('tiene_acceso', true, 'estado', 'admin');
  end if;
  if not v_perfil.activo then
    return jsonb_build_object('tiene_acceso', false, 'estado', 'cuenta_bloqueada', 'motivo', v_perfil.motivo_bloqueo);
  end if;

  select x.id into v_empresa from (
    select e.id from public.empresas e where e.creado_por = auth.uid()
    union all
    select m.empresa_id from public.empresa_miembros m
     where m.user_id = auth.uid() and coalesce(m.estado, 'activo') = 'activo'
  ) x limit 1;

  if v_empresa is null then
    return jsonb_build_object('tiene_acceso', true, 'estado', 'sin_empresa');
  end if;

  select * into v_sus from public.suscripciones where empresa_id = v_empresa;
  if not found then
    return jsonb_build_object('tiene_acceso', false, 'estado', 'sin_suscripcion', 'empresa_id', v_empresa);
  end if;
  select * into v_plan from public.planes where id = v_sus.plan_id;

  v_estado := case when v_sus.estado in ('prueba','activa') and v_sus.vence_at <= now() then 'vencida' else v_sus.estado end;
  v_acceso := v_estado in ('prueba','activa');
  v_dias   := ceil(extract(epoch from (v_sus.vence_at - now())) / 86400)::int;

  return jsonb_build_object(
    'tiene_acceso', v_acceso, 'estado', v_estado, 'empresa_id', v_empresa,
    'plan', v_plan.nombre, 'periodo', v_plan.periodo, 'vence_at', v_sus.vence_at,
    'dias_restantes', v_dias, 'es_prueba', v_estado = 'prueba', 'motivo', v_sus.motivo_suspension);
end $$;

-- 7. Vistas para el panel (respetan RLS del usuario que consulta) ---
create or replace view public.v_admin_empresas with (security_invoker = true) as
select
  e.id as empresa_id, e.nombre_comercial, e.razon_social, e.nit, e.ciudad, e.whatsapp, e.logo_url, e.created_at,
  e.creado_por as propietario_id,
  p.full_name as propietario_nombre, p.email as propietario_email, p.telefono as propietario_telefono,
  s.id as suscripcion_id, s.plan_id, pl.nombre as plan_nombre, pl.periodo as plan_periodo,
  s.inicio_at, s.vence_at, s.motivo_suspension,
  case when s.id is null then 'sin_suscripcion'
       when s.estado in ('prueba','activa') and s.vence_at <= now() then 'vencida'
       else s.estado end as estado_efectivo,
  case when s.vence_at is null then null
       else ceil(extract(epoch from (s.vence_at - now())) / 86400)::int end as dias_restantes,
  (select count(*) from public.empresa_miembros m where m.empresa_id = e.id)::int as miembros
from public.empresas e
left join public.profiles p on p.id = e.creado_por
left join public.suscripciones s on s.empresa_id = e.id
left join public.planes pl on pl.id = s.plan_id;

create or replace view public.v_admin_propietarios with (security_invoker = true) as
select p.id, p.full_name, p.email, p.telefono, p.avatar_url, p.activo, p.motivo_bloqueo,
       p.created_at, p.ultimo_acceso_at, count(e.id)::int as empresas
from public.profiles p
join public.empresas e on e.creado_por = p.id
group by p.id;

create or replace view public.v_admin_pagos with (security_invoker = true) as
select pg.id, pg.empresa_id, e.nombre_comercial, pl.nombre as plan_nombre, pl.periodo as plan_periodo,
       pg.monto, pg.moneda, pg.metodo, pg.referencia, pg.comprobante_url, pg.estado, pg.motivo_rechazo,
       pg.periodo_desde, pg.periodo_hasta, pg.notas, pg.created_at, pg.confirmado_at
from public.pagos_suscripcion pg
join public.empresas e on e.id = pg.empresa_id
join public.planes pl on pl.id = pg.plan_id;

create or replace function public.admin_metricas()
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.es_admin_plataforma() then raise exception 'No autorizado'; end if;
  select jsonb_build_object(
    'empresas_total',  count(*),
    'en_prueba',       count(*) filter (where estado_efectivo = 'prueba'),
    'activas',         count(*) filter (where estado_efectivo = 'activa'),
    'vencidas',        count(*) filter (where estado_efectivo = 'vencida'),
    'suspendidas',     count(*) filter (where estado_efectivo = 'suspendida'),
    'por_vencer',      count(*) filter (where estado_efectivo in ('prueba','activa') and dias_restantes <= 3)
  ) into r from public.v_admin_empresas;

  return r || jsonb_build_object(
    'solicitudes_pendientes', (select count(*) from public.solicitudes_propietario where estado = 'pendiente'),
    'pagos_pendientes',       (select count(*) from public.pagos_suscripcion where estado = 'pendiente'),
    'ingresos_semana',        coalesce((select sum(monto) from public.pagos_suscripcion
                                where estado = 'confirmado' and confirmado_at >= date_trunc('week', now())), 0),
    'ingresos_mes',           coalesce((select sum(monto) from public.pagos_suscripcion
                                where estado = 'confirmado' and confirmado_at >= date_trunc('month', now())), 0)
  );
end $$;

-- NOTA: revisa que empresas.es_singleton no tenga un índice único que impida varias empresas:
--   select indexdef from pg_indexes where tablename = 'empresas';
