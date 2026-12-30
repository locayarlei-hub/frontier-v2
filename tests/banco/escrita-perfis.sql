begin;
set local plpgsql.check_asserts = on;
-- Mesmo uma política permissiva adicionada depois não pode ampliar o acesso.
create policy permissiva on public.profiles for all using (true) with check (true);
insert into auth.users(id) values ('33333333-3333-4333-8333-333333333333');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111"}';
do $$
declare
  outra uuid := '33333333-3333-4333-8333-333333333333';
begin
  update public.profiles set bio = 'Teste' where id = auth.uid();
  assert found;
  update public.profiles set bio = 'Alheia' where id <> auth.uid();
  assert not found;
  delete from public.profiles where id <> auth.uid();
  assert not found;

  begin
    update public.profiles set id = outra where id = auth.uid();
    raise exception 'Transferiu perfil';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.profiles(id, name, username) values (outra, 'Outra', 'outra');
    raise exception 'Criou perfil alheio';
  exception when insufficient_privilege then null;
  end;
end $$;

set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333"}';
insert into public.profiles(id, name, username) values (auth.uid(), 'Sol', 'sol');
do $$
begin
  assert (select count(*) = 1 and min(name) = 'Sol' from public.profiles);
end $$;

-- Um visitante continua sem acesso mesmo com um identificador na sessão.
set local role anon;
do $$
begin
  assert not exists (select from public.profiles);
  delete from public.profiles;
  assert not found;
  begin
    insert into public.profiles(id, name, username) values (gen_random_uuid(), 'Visitante', 'visita');
    raise exception 'Visitante criou perfil';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
