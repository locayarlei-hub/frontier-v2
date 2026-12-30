-- Cenário fictício com políticas de vários clientes. Uso exclusivo em banco vazio.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  username text unique not null,
  email text,
  bio text
);
insert into public.profiles(id, name, username, email)
  select id, raw_user_meta_data->>'display_name', split_part(email, '@', 1), email from auth.users;
alter table public.profiles enable row level security;
grant select, insert, update, delete on public.profiles to authenticated;

create policy titular on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);
create policy leitura_geral on public.profiles for select to anon, authenticated using (true);
create policy leitura_interna on public.profiles for select to authenticated using (true);
