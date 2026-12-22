-- =====================================================================
-- UroStock · Esquema del servidor (Supabase)
-- Pegar entero en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- 1. Tablas -------------------------------------------------------------
-- docs: un registro por artículo, caja, equipo, kit, urólogo, pedido,
--       desperfecto, recuento o procedimiento registrado.
create table if not exists public.docs (
  kind       text not null,
  id         text not null,
  data       jsonb not null,
  "by"       text,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);

-- moves: movimientos de material. Solo se añaden; nunca se editan ni se
-- borran. Las existencias se calculan a partir de aquí.
create table if not exists public.moves (
  id         text primary key,
  ts         bigint not null,
  t          text not null,
  i          text not null,
  q          integer,
  v          integer,
  prev       integer,
  "by"       text,
  k          text,
  n          text,
  reg        text,
  created_at timestamptz not null default now()
);
create index if not exists moves_ts on public.moves (ts);

-- 2. Niveles de acceso ----------------------------------------------------
-- Un usuario por nivel. Si cambias estos correos, cámbialos también en
-- js/config.js.
create or replace function public.urostock_nivel() returns text
language sql stable as $$
  select case auth.jwt() ->> 'email'
    when 'quirofano@urostock.app'   then 'qx'
    when 'almacen@urostock.app'     then 'alm'
    when 'supervision@urostock.app' then 'adm'
  end
$$;

alter table public.docs  enable row level security;
alter table public.moves enable row level security;

drop policy if exists docs_select on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists moves_select on public.moves;
drop policy if exists moves_insert on public.moves;

-- Lectura: almacén y supervisión leen todo. Quirófano solo lo necesario
-- para registrar (catálogo, cajas, equipos, kits, urólogos y registros).
create policy docs_select on public.docs for select to authenticated using (
  public.urostock_nivel() in ('alm','adm')
  or (public.urostock_nivel() = 'qx' and kind in ('item','eq','box','kit','sg','one','reg'))
);

-- Escritura:
--  · Supervisión: todo.
--  · Almacén: artículos (lotes), equipos, cajas, desperfectos, recuentos,
--    pedidos (llegadas), registros y la lista de nombres.
--  · Quirófano: solo registros de procedimientos y la lista de nombres.
create policy docs_insert on public.docs for insert to authenticated with check (
  public.urostock_nivel() = 'adm'
  or (public.urostock_nivel() = 'alm' and (kind in ('item','eq','box','def','count','order','reg') or (kind = 'one' and id = 'names')))
  or (public.urostock_nivel() = 'qx'  and (kind = 'reg' or (kind = 'one' and id = 'names')))
);
create policy docs_update on public.docs for update to authenticated using (
  public.urostock_nivel() = 'adm'
  or (public.urostock_nivel() = 'alm' and (kind in ('item','eq','box','def','count','order','reg') or (kind = 'one' and id = 'names')))
  or (public.urostock_nivel() = 'qx'  and (kind = 'reg' or (kind = 'one' and id = 'names')))
) with check (
  public.urostock_nivel() = 'adm'
  or (public.urostock_nivel() = 'alm' and (kind in ('item','eq','box','def','count','order','reg') or (kind = 'one' and id = 'names')))
  or (public.urostock_nivel() = 'qx'  and (kind = 'reg' or (kind = 'one' and id = 'names')))
);
-- No hay política de borrado: nadie puede borrar datos desde la app.

-- Movimientos: los tres niveles añaden; solo almacén y supervisión leen.
create policy moves_insert on public.moves for insert to authenticated with check (public.urostock_nivel() is not null);
create policy moves_select on public.moves for select to authenticated using (public.urostock_nivel() in ('alm','adm'));

-- 3. Fotos de desperfectos (privadas) ----------------------------------------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false) on conflict (id) do nothing;
drop policy if exists fotos_insert on storage.objects;
drop policy if exists fotos_select on storage.objects;
create policy fotos_insert on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.urostock_nivel() in ('alm','adm'));
create policy fotos_select on storage.objects for select to authenticated using (bucket_id = 'fotos' and public.urostock_nivel() in ('alm','adm'));

-- 4. Actualización en tiempo real ---------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.moves;
exception when duplicate_object then null; end $$;
