-- ============================================================================
-- LinksVi — Endurecimento de Segurança e Escalabilidade de Métricas
-- ============================================================================
-- Execute este script inteiro no SQL Editor do Supabase (Project > SQL Editor > New query).
-- Ele é seguro de rodar mais de uma vez (idempotente) e retrocompatível com dados existentes.
--
-- O QUE ESTE SCRIPT REALIZA:
-- 1. Criptografia de Senhas com Bcrypt (pgcrypto):
--    - As senhas deixam de ser armazenadas em texto puro.
--    - Migra automaticamente senhas legadas existentes para hash salted Bcrypt.
--    - Protege as funções de login, salvar config e gerenciamento contra vazamentos.
--
-- 2. Tabela Dedicada de Métricas (store_daily_stats):
--    - Desacopla o registro de visualizações e cliques da tabela principal `stores`.
--    - Elimina completamente o problema de contenção de locks de linha (row locks)
--      e dead tuples no PostgreSQL quando muitos visitantes acessam links simultaneamente.
--    - Migra o histórico existente de `config->'stats'->'daily'` para a nova tabela.
-- ============================================================================

-- 0) Habilita a extensão pgcrypto para hashing seguro com Bcrypt
-- 0) Habilita a extensão pgcrypto (no Supabase ela reside no schema extensions)
create extension if not exists pgcrypto with schema extensions;
set search_path = public, extensions;

-- 1) Garante que a tabela `stores` existe com RLS ligado
alter table if exists public.stores enable row level security;

-- 2) Restringe a leitura pública da coluna `password`.
--    `id` e `config` continuam públicos (necessários para a página pública funcionar).
revoke select on public.stores from anon, authenticated;
grant select (id, config) on public.stores to anon, authenticated;

-- Revoga escritas diretas na tabela stores da chave pública (anon)
revoke insert, update, delete on public.stores from anon, authenticated;

-- ============================================================================
-- NOVA TABELA: store_daily_stats (Escalabilidade de Métricas)
-- ============================================================================
create table if not exists public.store_daily_stats (
  store_id text not null references public.stores(id) on delete cascade,
  date date not null,
  views int not null default 0,
  clicks jsonb not null default '{}'::jsonb,
  sources jsonb not null default '{}'::jsonb,
  primary key (store_id, date)
);

create index if not exists idx_store_daily_stats_store_date on public.store_daily_stats (store_id, date desc);

alter table public.store_daily_stats enable row level security;
grant select on public.store_daily_stats to anon, authenticated;
revoke insert, update, delete on public.store_daily_stats from anon, authenticated;
-- Com RLS ligado e sem política, a leitura volta sempre vazia (sem erro) e o
-- painel não mostra as estatísticas. Gravação continua só pela RPC.
drop policy if exists "Leitura pública das métricas" on public.store_daily_stats;
create policy "Leitura pública das métricas" on public.store_daily_stats
  for select to anon, authenticated using (true);

-- ============================================================================
-- FUNÇÕES INTERNAS DE VALIDAÇÃO DE SENHA (BCRYPT + AUTO-UPGRADE TRANSPARENTE)
-- ============================================================================

create or replace function public.verify_store_password(p_id text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_stored text;
begin
  select password into v_stored from public.stores where id = p_id;
  if v_stored is null then
    return false;
  end if;

  -- Se a senha já for hash Bcrypt ($2a$, $2b$, $2y$)
  if v_stored like '$2%' then
    return (crypt(p_password, v_stored) = v_stored);
  else
    -- Legado em texto puro: compara e faz auto-upgrade transparente para hash Bcrypt
    if v_stored = p_password then
      update public.stores
      set password = crypt(p_password, gen_salt('bf', 10))
      where id = p_id;
      return true;
    end if;
    return false;
  end if;
end;
$$;

create or replace function public.verify_admin_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r record;
begin
  for r in select id, password from public.stores where id in ('contato@linksvi.com.br', 'contato@linkvi.com.br') loop
    if r.password like '$2%' then
      if crypt(p_password, r.password) = r.password then
        return true;
      end if;
    else
      if r.password = p_password then
        update public.stores
        set password = crypt(p_password, gen_salt('bf', 10))
        where id = r.id;
        return true;
      end if;
    end if;
  end loop;
  return false;
end;
$$;

-- Revoga execução pública das funções internas de validação
revoke all on function public.verify_store_password(text, text) from public, anon, authenticated;
revoke all on function public.verify_admin_password(text) from public, anon, authenticated;

-- ============================================================================
-- FUNÇÕES RPC PÚBLICAS (AUTORIZADAS VIA SENHA)
-- ============================================================================

-- 3) Login: recebe usuário + senha, valida o hash e retorna o ID da loja
create or replace function public.login_store(p_username text, p_password text)
returns table(id text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_target_id text;
  v_authorized boolean := false;
begin
  if p_username in ('contato@linksvi.com.br', 'contato@linkvi.com.br') then
    v_authorized := public.verify_admin_password(p_password);
    if v_authorized then
      select s.id into v_target_id
      from public.stores s
      where s.id in ('contato@linksvi.com.br', 'contato@linkvi.com.br')
      limit 1;
      return query select v_target_id;
    end if;
  else
    v_authorized := public.verify_store_password(p_username, p_password);
    if v_authorized then
      return query select p_username;
    end if;
  end if;
  return;
end;
$$;

revoke all on function public.login_store(text, text) from public;
grant execute on function public.login_store(text, text) to anon, authenticated;

-- 4) Salvar a configuração de uma loja (autosave do painel)
create or replace function public.update_store_config(p_store_id text, p_password text, p_new_config jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_authorized boolean;
  v_final_config jsonb;
begin
  v_authorized := public.verify_store_password(p_store_id, p_password) or public.verify_admin_password(p_password);

  if not v_authorized then
    return false;
  end if;

  -- Remove a chave 'stats' de dentro de p_new_config se presente,
  -- pois as métricas agora residem na tabela store_daily_stats
  v_final_config := p_new_config - 'stats';

  update public.stores set config = v_final_config where id = p_store_id;
  return true;
end;
$$;

revoke all on function public.update_store_config(text, text, jsonb) from public;
grant execute on function public.update_store_config(text, text, jsonb) to anon, authenticated;

-- 5) Criar uma loja nova — só o admin pode. A senha já é gravada com hash Bcrypt.
create or replace function public.create_store(p_admin_password text, p_store_id text, p_store_password text, p_config jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.verify_admin_password(p_admin_password) then
    return false;
  end if;

  insert into public.stores (id, password, config)
  values (p_store_id, crypt(p_store_password, gen_salt('bf', 10)), p_config - 'stats');
  return true;
end;
$$;

revoke all on function public.create_store(text, text, text, jsonb) from public;
grant execute on function public.create_store(text, text, text, jsonb) to anon, authenticated;

-- 6) Trocar a senha de uma loja — só o admin pode. Grava com hash Bcrypt.
create or replace function public.update_store_password(p_admin_password text, p_target_id text, p_new_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.verify_admin_password(p_admin_password) then
    return false;
  end if;

  update public.stores
  set password = crypt(p_new_password, gen_salt('bf', 10))
  where id = p_target_id;
  return true;
end;
$$;

revoke all on function public.update_store_password(text, text, text) from public;
grant execute on function public.update_store_password(text, text, text) to anon, authenticated;

-- 7) Apagar uma loja — só o admin pode.
create or replace function public.delete_store(p_admin_password text, p_target_id text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.verify_admin_password(p_admin_password) then
    return false;
  end if;

  delete from public.stores where id = p_target_id;
  return true;
end;
$$;

revoke all on function public.delete_store(text, text) from public;
grant execute on function public.delete_store(text, text) to anon, authenticated;

-- 8) Exibir senha (legado): senhas com hash Bcrypt são unidirecionais e irreversíveis.
create or replace function public.admin_reveal_password(p_admin_password text, p_target_id text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.verify_admin_password(p_admin_password) then
    return null;
  end if;
  return '[Protegido com Bcrypt]';
end;
$$;

revoke all on function public.admin_reveal_password(text, text) from public;
grant execute on function public.admin_reveal_password(text, text) to anon, authenticated;

-- ============================================================================
-- 9) RASTREAMENTO ATÔMICO E CONCORRENTE DE MÉTRICAS (store_daily_stats)
-- ============================================================================
create or replace function public.track_view_or_click(
  p_store_id text,
  p_action text, -- 'view' ou 'click'
  p_today_str text, -- 'YYYY-MM-DD'
  p_link_index text default null, -- ID único do link ou índice (e.g. 'lnk_123' ou '0')
  p_referrer text default null -- Origem do tráfego (e.g. 'instagram', 'tiktok', 'whatsapp', 'direct', etc.)
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_date date;
  v_ref_clean text;
begin
  -- Ignora rastreamento em testes, localhost e endereços locais
  if p_referrer is not null and (
    lower(p_referrer) like '%127.0.0.1%' or
    lower(p_referrer) like '%localhost%' or
    lower(p_referrer) like '192.168.%' or
    lower(p_referrer) like '10.%' or
    lower(p_referrer) in ('test', 'preview')
  ) then
    return true;
  end if;

  -- Converte a data com fallback para a data atual do servidor
  begin
    v_date := p_today_str::date;
  exception when others then
    v_date := current_date;
  end;

  -- Garante que a loja existe
  if not exists (select 1 from public.stores where id = p_store_id) then
    return false;
  end if;

  -- Garante que o registro diário existe na tabela de métricas (atômico)
  insert into public.store_daily_stats (store_id, date, views, clicks, sources)
  values (p_store_id, v_date, 0, '{}'::jsonb, '{}'::jsonb)
  on conflict (store_id, date) do nothing;

  if p_action = 'view' then
    v_ref_clean := null;
    if p_referrer is not null and length(trim(p_referrer)) > 0 then
      v_ref_clean := lower(trim(p_referrer));
    end if;

    if v_ref_clean is not null then
      update public.store_daily_stats
      set views = views + 1,
          sources = jsonb_set(
            sources,
            array[v_ref_clean],
            to_jsonb(coalesce((sources ->> v_ref_clean)::int, 0) + 1)
          )
      where store_id = p_store_id and date = v_date;
    else
      update public.store_daily_stats
      set views = views + 1
      where store_id = p_store_id and date = v_date;
    end if;

  elsif p_action = 'click' and p_link_index is not null then
    update public.store_daily_stats
    set clicks = jsonb_set(
          clicks,
          array[p_link_index],
          to_jsonb(coalesce((clicks ->> p_link_index)::int, 0) + 1)
        )
    where store_id = p_store_id and date = v_date;
  end if;

  return true;
end;
$$;

revoke all on function public.track_view_or_click(text, text, text, text, text) from public;
grant execute on function public.track_view_or_click(text, text, text, text, text) to anon, authenticated;

-- 10) Limpeza de dados de teste
create or replace function public.clean_store_test_data(p_store_id text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_authorized boolean;
begin
  v_authorized := public.verify_store_password(p_store_id, p_password) or public.verify_admin_password(p_password);
  if not v_authorized then
    return false;
  end if;

  -- Remove fontes de teste da tabela store_daily_stats
  update public.store_daily_stats
  set sources = sources - '127.0.0.1' - 'localhost' - 'test'
  where store_id = p_store_id;

  return true;
end;
$$;

revoke all on function public.clean_store_test_data(text, text) from public;
grant execute on function public.clean_store_test_data(text, text) to anon, authenticated;

-- ============================================================================
-- 11) MIGRAÇÃO DE DADOS EXISTENTES (EXECUTADA AUTOMATICAMENTE AO RODAR O SCRIPT)
-- ============================================================================

-- A) Migra histórico de métricas de `config->'stats'->'daily'` para `store_daily_stats`
do $$
declare
  r record;
  d_key text;
  d_val jsonb;
  v_views int;
  v_clicks jsonb;
  v_sources jsonb;
begin
  for r in select id, config -> 'stats' -> 'daily' as daily from public.stores where config -> 'stats' -> 'daily' is not null loop
    for d_key, d_val in select * from jsonb_each(r.daily) loop
      begin
        v_views := coalesce((d_val ->> 'views')::int, 0);
        v_clicks := coalesce(d_val -> 'clicks', '{}'::jsonb);
        v_sources := coalesce(d_val -> 'sources', '{}'::jsonb);

        insert into public.store_daily_stats (store_id, date, views, clicks, sources)
        values (r.id, d_key::date, v_views, v_clicks, v_sources)
        on conflict (store_id, date) do update set
          views = greatest(store_daily_stats.views, excluded.views),
          clicks = store_daily_stats.clicks || excluded.clicks,
          sources = store_daily_stats.sources || excluded.sources;
      exception when others then
        -- ignora registros com chave de data não conversível
      end;
    end loop;
  end loop;
end;
$$;

-- B) Criptografa todas as senhas legadas existentes em texto plano para hash Bcrypt
set search_path = public, extensions;

update public.stores
set password = crypt(password, gen_salt('bf', 10))
where password is not null and password not like '$2%';
