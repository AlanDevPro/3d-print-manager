-- =====================================================================
-- OPCIONAL (recomendado): bloqueo REAL en el servidor.
-- El SuscripcionGate bloquea la UI; esto bloquea también la API de Supabase,
-- así nadie puede saltarse el bloqueo con otro cliente. Pruébalo primero con
-- una empresa de prueba suspendida.
-- =====================================================================
create or replace function public.empresa_tiene_acceso(p_empresa_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.suscripciones s
     where s.empresa_id = p_empresa_id and s.estado in ('prueba','activa') and s.vence_at > now()
  );
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'clientes','filamentos','impresoras','cotizaciones','pedidos','ingresos','egresos',
    'catalogo_productos','accesorios','configuracion_empresa'
  ] loop
    if exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = t and column_name = 'empresa_id') then
      execute format('drop policy if exists bloqueo_suscripcion on public.%I', t);
      execute format($f$create policy bloqueo_suscripcion on public.%I as restrictive for all to authenticated
        using (public.es_admin_plataforma() or public.empresa_tiene_acceso(empresa_id))
        with check (public.es_admin_plataforma() or public.empresa_tiene_acceso(empresa_id))$f$, t);
    end if;
  end loop;
end $$;
