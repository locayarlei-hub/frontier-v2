-- A transação sempre termina sem persistir as operações de teste.
begin;
set local plpgsql.check_asserts = on;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111"}';
do $$
declare
  tabela text;
  titular uuid := auth.uid();
  outro uuid := '22222222-2222-4222-8222-222222222222';
  total int;
  linha text;
begin
  assert (select count(*) = 1 and min(display_name) = 'Ana' from profiles), 'Perfil errado';
  update profiles set display_name = 'Ana atualizada' where id = titular;
  assert found;
  update profiles set display_name = 'Outro' where id = outro;
  assert not found;

  foreach tabela in array array[
    'projects','finance_entries','accounts','notes','note_folders','pets','calendar_events',
    'vehicles','study_sessions','books','habits','habit_logs','notifications','debts'
  ] loop
    execute format('select count(*) from %I where user_id <> $1', tabela) into total using titular;
    assert total = 0, tabela || ': leitura cruzada';
    execute format('insert into %I(id,user_id) values ($1,$2)', tabela) using 'proprio', titular;
    execute format('update %I set payload = $1 where id = $2', tabela) using '{"ok":true}'::jsonb, 'proprio';
    get diagnostics total = row_count;
    assert total = 1, tabela || ': alteração própria';
    execute format('select payload->>''ok'' from %I where id = $1', tabela) into linha using 'proprio';
    assert linha = 'true', tabela || ': leitura própria';
    execute format('update %I set payload = $1 where user_id = $2', tabela) using '{}'::jsonb, outro;
    get diagnostics total = row_count;
    assert total = 0, tabela || ': edição cruzada';
    execute format('delete from %I where user_id = $1', tabela) using outro;
    get diagnostics total = row_count;
    assert total = 0, tabela || ': exclusão cruzada';
    begin
      execute format('insert into %I(id,user_id) values ($1,$2)', tabela) using 'terceiro', outro;
      raise exception 'Gravação em outra conta em %', tabela;
    exception when insufficient_privilege then null;
    end;
    begin
      execute format('update %I set user_id = $1 where id = $2', tabela) using outro, 'proprio';
      raise exception 'Troca de titular em %', tabela;
    exception when insufficient_privilege then null;
    end;
    execute format('delete from %I where id = $1', tabela) using 'proprio';
    get diagnostics total = row_count;
    assert total = 1, tabela || ': exclusão própria';
  end loop;

  assert (select count(*) = 1 and bool_and(user_id = titular) from push_subscriptions);
  update push_subscriptions set enabled = false where user_id = outro;
  assert not found;
  delete from push_subscriptions where user_id = outro;
  assert not found;
  begin
    insert into push_subscriptions(user_id,endpoint,subscription) values(outro,'https://teste.invalid/3','{}');
    raise exception 'Assinatura para outra conta';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from push_delivery_log;
    assert not found, 'Histórico de entrega visível';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into push_delivery_log(user_id,delivery_key) values (titular, 'extra');
    raise exception 'Histórico de entrega alterado';
  exception when insufficient_privilege then null;
  end;

  assert (select count(*) = 1 and bool_and(name = titular || '/nota.txt') from storage.objects);
  insert into storage.objects(bucket_id,name) values ('frontier-attachments',titular || '/teste.txt');
  begin
    update storage.objects set name = outro || '/movido.txt' where name = titular || '/teste.txt';
    raise exception 'Arquivo transferido entre usuários';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects(bucket_id,name) values ('frontier-attachments',outro || '/novo.txt');
    raise exception 'Arquivo em pasta alheia';
  exception when insufficient_privilege then null;
  end;
  delete from storage.objects where name = outro || '/nota.txt';
  assert not found;
end $$;

set local role anon;
set local request.jwt.claims = '{}';
do $$
declare
  tabela text;
  total int;
begin
  assert auth.uid() is null;
  for tabela in select tablename from pg_tables where schemaname = 'public' loop
    execute format('select count(*) from public.%I', tabela) into total;
    assert total = 0, tabela || ': leitura anônima';
    execute format('delete from public.%I', tabela);
    get diagnostics total = row_count;
    assert total = 0, tabela || ': exclusão anônima';
  end loop;
  assert not exists (select from storage.objects);
  begin
    insert into finance_entries(id,user_id) values ('anon','11111111-1111-4111-8111-111111111111');
    raise exception 'Gravação anônima';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
