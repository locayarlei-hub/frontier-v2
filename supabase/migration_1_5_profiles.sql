-- FRONTIER 1.5 — Privacidade dos perfis
-- Antes de usar em uma base compartilhada, confira os consumidores de profiles.
-- Ver docs/BANCO_E_SEGURANCA.md. Não substitui as políticas que concedem acesso.
do $frontier$
begin
  lock table public.profiles in access exclusive mode nowait;

  -- O identificador do perfil deve ser o do titular no Auth.
  if not exists (
    select 1 from pg_catalog.pg_constraint fk
    join pg_catalog.pg_attribute p on p.attrelid = fk.conrelid and p.attname = 'id'
    join pg_catalog.pg_attribute u on u.attrelid = fk.confrelid and u.attname = 'id'
    where fk.contype = 'f' and fk.convalidated
      and fk.conrelid = 'public.profiles'::regclass and fk.confrelid = 'auth.users'::regclass
      and fk.conkey = array[p.attnum] and fk.confkey = array[u.attnum]
      and p.atttypid = 'uuid'::regtype and p.attnotnull
  ) then
    raise exception 'Confira o vínculo entre profiles.id e auth.users.id antes da migração';
  end if;

  if exists (
    select 1 from pg_catalog.pg_roles r
    join pg_catalog.pg_class c on c.oid = 'public.profiles'::regclass
    where r.rolname in ('anon', 'authenticated')
      and (r.rolsuper or r.rolbypassrls or pg_catalog.pg_has_role(r.oid, c.relowner, 'USAGE'))
  ) then
    raise exception 'Os papéis de cliente precisam estar sujeitos à segurança por linha';
  end if;

  alter table public.profiles enable row level security;

  -- Políticas restritivas limitam inclusive permissões mais amplas de outros clientes.
  drop policy if exists frontier_profiles_no_anon on public.profiles;
  create policy frontier_profiles_no_anon on public.profiles
    as restrictive for all to anon using (false) with check (false);

  drop policy if exists frontier_profiles_owner_only on public.profiles;
  create policy frontier_profiles_owner_only on public.profiles
    as restrictive for all to authenticated
    using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
end
$frontier$;
