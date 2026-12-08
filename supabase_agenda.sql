-- ============================================================================
-- LinksVi — Agenda online (agendamento de horários)
-- ============================================================================
-- ARQUIVO ÚNICO DA AGENDA: tudo o que a agenda precisa no banco está aqui.
-- Execute este script inteiro no SQL Editor do Supabase (Project > SQL Editor > New query).
-- Pode rodar mais de uma vez (idempotente): numa loja que já usa a agenda ele só
-- atualiza o que mudou, sem apagar agendamentos. Depende de supabase_security_hardening.sql
-- (usa verify_store_password / verify_admin_password).
--
-- PARTES: agendamentos e bloqueios · acesso dos profissionais · recebimentos, PIX e
-- comissão · profissional/dono marcam horário · clientes · ficha do cliente ·
-- clientes sumidos · avisos com o app fechado (push).
--
-- O QUE CRIA:
--   • Tabela bookings        → os agendamentos (nome e telefone do cliente ficam aqui).
--   • Tabela booking_blocks  → horários bloqueados pela loja (folga, feriado...).
--   • Nenhuma das duas pode ser lida direto pela chave pública: tudo passa pelas
--     funções abaixo, que só devolvem o necessário.
--   • O banco impede dois agendamentos no mesmo horário para o mesmo profissional
--     (restrição de exclusão), mesmo se dois clientes confirmarem ao mesmo tempo.
--
-- A configuração (profissionais, serviços, horário de funcionamento) fica em
-- stores.config -> 'booking' e é salva pelo painel junto com o resto da loja.
-- Fuso: America/Sao_Paulo.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  store_id       text not null references public.stores(id) on delete cascade,
  pro_id         text not null,
  pro_name       text not null,
  service_id     text not null,
  service_name   text not null,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  customer_name  text not null,
  customer_phone text not null,           -- só dígitos
  code           text not null,           -- 4 dígitos, para o cliente cancelar
  status         text not null default 'pendente'
                 check (status in ('pendente','confirmado','recusado','cancelado','faltou','concluido')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- Preço do serviço no momento do pedido (null = sem preço). Fica guardado para o
-- relatório não mudar se o dono trocar o preço depois.
alter table public.bookings add column if not exists price numeric(10,2);

create index if not exists idx_bookings_store_start on public.bookings (store_id, starts_at);
create index if not exists idx_bookings_store_phone on public.bookings (store_id, customer_phone);

-- Dois pedidos ativos (pendente/confirmado) do mesmo profissional não podem se sobrepor
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_no_overlap') then
    alter table public.bookings add constraint bookings_no_overlap
      exclude using gist (
        store_id with =,
        pro_id with =,
        tstzrange(starts_at, ends_at, '[)') with &&
      ) where (status in ('pendente','confirmado'));
  end if;
end $$;

create table if not exists public.booking_blocks (
  id         uuid primary key default gen_random_uuid(),
  store_id   text not null references public.stores(id) on delete cascade,
  pro_id     text,                         -- null = loja inteira
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists idx_booking_blocks_store_start on public.booking_blocks (store_id, starts_at);

alter table public.bookings enable row level security;
alter table public.booking_blocks enable row level security;
revoke all on public.bookings from anon, authenticated;
revoke all on public.booking_blocks from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funções internas
-- ---------------------------------------------------------------------------
create or replace function public._booking_auth(p_store_id text, p_password text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select public.verify_store_password(p_store_id, p_password) or public.verify_admin_password(p_password);
$$;
revoke all on function public._booking_auth(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PÚBLICO: horários ocupados (sem nenhum dado de cliente)
-- ---------------------------------------------------------------------------
create or replace function public.booking_busy(p_store_id text, p_from timestamptz, p_to timestamptz)
returns table(pro_id text, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select b.pro_id, b.starts_at, b.ends_at
    from public.bookings b
   where b.store_id = p_store_id
     and b.status in ('pendente','confirmado')
     and b.starts_at < least(p_to, p_from + interval '45 days')
     and b.ends_at > p_from
  union all
  select coalesce(k.pro_id, '*'), k.starts_at, k.ends_at
    from public.booking_blocks k
   where k.store_id = p_store_id
     and k.starts_at < least(p_to, p_from + interval '45 days')
     and k.ends_at > p_from;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: primeiro nome de quem já agendou com esse telefone
-- ---------------------------------------------------------------------------
create or replace function public.booking_lookup(p_store_id text, p_phone text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select split_part(trim(b.customer_name), ' ', 1)
    from public.bookings b
   where b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
   order by b.created_at desc
   limit 1;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: pedir um horário
--   Erros (texto da exceção): agenda_desativada, servico_invalido, profissional_invalido,
--   dados_invalidos, fora_do_prazo, fora_do_horario, horario_ocupado, limite_agendamentos
-- ---------------------------------------------------------------------------
create or replace function public.booking_create(
  p_store_id text, p_pro_id text, p_service_id text, p_starts_at timestamptz,
  p_name text, p_phone text
)
returns table(id uuid, code text, status text, starts_at timestamptz, ends_at timestamptz, pro_name text, service_name text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tz      constant text := 'America/Sao_Paulo';
  v_cfg     jsonb;
  v_svc     jsonb;
  v_pro     jsonb;
  v_minutes int;
  v_end     timestamptz;
  v_phone   text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name    text := left(trim(coalesce(p_name, '')), 80);
  v_lstart  timestamp;
  v_lend    timestamp;
  v_ok      boolean := false;
  v_iv      jsonb;
  v_code    text;
  v_prev    text;
  v_price   numeric(10,2);
  v_row     public.bookings%rowtype;
begin
  select s.config -> 'booking' into v_cfg from public.stores s where s.id = p_store_id;
  if v_cfg is null or coalesce((v_cfg ->> 'enabled')::boolean, true) = false then
    raise exception 'agenda_desativada';
  end if;

  select e into v_svc from jsonb_array_elements(coalesce(v_cfg -> 'services', '[]'::jsonb)) e
   where e ->> 'id' = p_service_id limit 1;
  if v_svc is null then raise exception 'servico_invalido'; end if;
  v_minutes := greatest(5, coalesce((v_svc ->> 'minutes')::int, 30));
  if coalesce(v_svc ->> 'price', '') ~ '^\d+(\.\d+)?$' then
    v_price := nullif(round((v_svc ->> 'price')::numeric, 2), 0);
  end if;

  select e into v_pro from jsonb_array_elements(coalesce(v_cfg -> 'pros', '[]'::jsonb)) e
   where e ->> 'id' = p_pro_id
     and coalesce((e ->> 'active')::boolean, true)
     and coalesce(e -> 'services', '[]'::jsonb) ? p_service_id
   limit 1;
  if v_pro is null then raise exception 'profissional_invalido'; end if;

  if length(v_phone) < 10 or length(v_phone) > 13 or length(v_name) < 2 then
    raise exception 'dados_invalidos';
  end if;

  v_end := p_starts_at + make_interval(mins => v_minutes);

  if p_starts_at < now() + make_interval(mins => coalesce((v_cfg ->> 'minNoticeMin')::int, 120))
     or p_starts_at > now() + make_interval(days => 7 * coalesce((v_cfg ->> 'maxWeeks')::int, 4) + 7) then
    raise exception 'fora_do_prazo';
  end if;

  -- Precisa caber inteiro dentro de um dos períodos do dia (horário próprio do
  -- profissional, se ele tiver; senão o horário da loja)
  v_lstart := p_starts_at at time zone v_tz;
  v_lend   := v_end at time zone v_tz;
  if v_lstart::date = v_lend::date or v_lend::time = '00:00' then
    for v_iv in select * from jsonb_array_elements(
                  coalesce(
                    (case when jsonb_typeof(v_pro -> 'hours') = 'object' then v_pro -> 'hours' else v_cfg -> 'hours' end)
                      -> (extract(dow from v_lstart)::int)::text,
                    '[]'::jsonb)) loop
      if (v_iv ->> 0)::time <= v_lstart::time
         and (case when (v_iv ->> 1) in ('24:00', '00:00') then time '23:59:59' else (v_iv ->> 1)::time end)
             >= (case when v_lend::time = '00:00' then time '23:59:59' else v_lend::time end) then
        v_ok := true;
      end if;
    end loop;
  end if;
  if not v_ok then raise exception 'fora_do_horario'; end if;

  if exists (select 1 from public.booking_blocks k
              where k.store_id = p_store_id
                and (k.pro_id is null or k.pro_id = p_pro_id)
                and k.starts_at < v_end and k.ends_at > p_starts_at) then
    raise exception 'horario_ocupado';
  end if;

  -- Evita abuso: no máximo 3 pedidos ativos futuros por telefone
  if (select count(*) from public.bookings b
       where b.store_id = p_store_id and b.customer_phone = v_phone
         and b.status in ('pendente','confirmado') and b.starts_at > now()) >= 3 then
    raise exception 'limite_agendamentos';
  end if;

  -- Cliente que já veio: a tela mostra só o primeiro nome; se ele manteve esse nome,
  -- guardamos o nome completo do último agendamento
  select b.customer_name into v_prev from public.bookings b
   where b.store_id = p_store_id and b.customer_phone = v_phone
   order by b.created_at desc limit 1;
  if v_prev is not null and lower(v_name) = lower(split_part(trim(v_prev), ' ', 1)) then
    v_name := v_prev;
  end if;

  v_code := lpad((floor(random() * 10000))::int::text, 4, '0');

  begin
    insert into public.bookings (store_id, pro_id, pro_name, service_id, service_name,
                                 starts_at, ends_at, customer_name, customer_phone, code, price)
    values (p_store_id, p_pro_id, coalesce(v_pro ->> 'name', p_pro_id), p_service_id,
            coalesce(v_svc ->> 'name', p_service_id), p_starts_at, v_end, v_name, v_phone, v_code, v_price)
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;

  return query select v_row.id, v_row.code, v_row.status, v_row.starts_at, v_row.ends_at, v_row.pro_name, v_row.service_name;
end;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: "Meus horários" — só dia, hora, serviço, profissional e situação
-- ---------------------------------------------------------------------------
-- O retorno mudou (ganhou customer_name), então a versão antiga precisa sair antes.
drop function if exists public.booking_mine(text, text);
create or replace function public.booking_mine(p_store_id text, p_phone text)
returns table(id uuid, starts_at timestamptz, ends_at timestamptz, service_name text, pro_name text, status text, customer_name text)
language sql
stable
security definer
set search_path = public, extensions
as $$
  -- Só o primeiro nome: quem sabe o telefone não vê o nome completo.
  select b.id, b.starts_at, b.ends_at, b.service_name, b.pro_name, b.status,
         split_part(btrim(b.customer_name), ' ', 1) as customer_name
    from public.bookings b
   where b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
     and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 10
     and b.starts_at > now() - interval '1 day'
   order by b.starts_at
   limit 20;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: cancelar com telefone + código
-- ---------------------------------------------------------------------------
create or replace function public.booking_cancel(p_store_id text, p_id uuid, p_phone text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_n int;
  v_limit int;
  v_starts timestamptz;
begin
  -- Prazo da loja: o cliente só cancela pela página até X minutos antes (0 = até a hora marcada).
  select greatest(coalesce((s.config -> 'booking' ->> 'cancelMinMin')::int, 0), 0)
    into v_limit from public.stores s where s.id = p_store_id;

  select b.starts_at into v_starts
    from public.bookings b
   where b.id = p_id
     and b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
     and b.code = trim(coalesce(p_code, ''))
     and b.status in ('pendente','confirmado');
  if v_starts is null then return false; end if;
  if v_starts <= now() + make_interval(mins => coalesce(v_limit, 0)) then
    raise exception 'prazo_cancelamento';
  end if;

  update public.bookings b
     set status = 'cancelado', updated_at = now()
   where b.id = p_id and b.store_id = p_store_id and b.status in ('pendente','confirmado');
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- PAINEL (exigem a senha da loja ou do admin)
-- ---------------------------------------------------------------------------
create or replace function public.booking_admin_list(p_store_id text, p_password text, p_from timestamptz, p_to timestamptz)
returns setof public.bookings
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query
    select * from public.bookings b
     where b.store_id = p_store_id
       and (
         (b.starts_at < p_to and b.ends_at > p_from)
         or (b.status = 'pendente' and b.starts_at > now())   -- pedidos pendentes sempre aparecem
       )
     order by b.starts_at
     limit 1000;
end;
$$;

create or replace function public.booking_admin_set_status(p_store_id text, p_password text, p_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if p_status not in ('pendente','confirmado','recusado','cancelado','faltou','concluido') then
    raise exception 'status_invalido';
  end if;
  begin
    update public.bookings b set status = p_status, updated_at = now()
     where b.id = p_id and b.store_id = p_store_id;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

create or replace function public.booking_admin_blocks(p_store_id text, p_password text, p_from timestamptz, p_to timestamptz)
returns setof public.booking_blocks
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query
    select * from public.booking_blocks k
     where k.store_id = p_store_id and k.starts_at < p_to and k.ends_at > p_from
     order by k.starts_at;
end;
$$;

create or replace function public.booking_admin_add_block(
  p_store_id text, p_password text, p_pro_id text, p_starts_at timestamptz, p_ends_at timestamptz, p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_id uuid;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if p_ends_at <= p_starts_at then raise exception 'dados_invalidos'; end if;
  insert into public.booking_blocks (store_id, pro_id, starts_at, ends_at, reason)
  values (p_store_id, nullif(p_pro_id, ''), p_starts_at, p_ends_at, left(coalesce(p_reason, ''), 120))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.booking_admin_remove_block(p_store_id text, p_password text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  delete from public.booking_blocks k where k.id = p_id and k.store_id = p_store_id;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------
revoke all on function public.booking_busy(text, timestamptz, timestamptz) from public;
revoke all on function public.booking_lookup(text, text) from public;
revoke all on function public.booking_create(text, text, text, timestamptz, text, text) from public;
revoke all on function public.booking_mine(text, text) from public;
revoke all on function public.booking_cancel(text, uuid, text, text) from public;
revoke all on function public.booking_admin_list(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_admin_set_status(text, text, uuid, text) from public;
revoke all on function public.booking_admin_blocks(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_admin_add_block(text, text, text, timestamptz, timestamptz, text) from public;
revoke all on function public.booking_admin_remove_block(text, text, uuid) from public;

grant execute on function public.booking_busy(text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_lookup(text, text) to anon, authenticated;
grant execute on function public.booking_create(text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.booking_mine(text, text) to anon, authenticated;
grant execute on function public.booking_cancel(text, uuid, text, text) to anon, authenticated;
grant execute on function public.booking_admin_list(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_admin_set_status(text, text, uuid, text) to anon, authenticated;
grant execute on function public.booking_admin_blocks(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_admin_add_block(text, text, text, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.booking_admin_remove_block(text, text, uuid) to anon, authenticated;

-- ============================================================================
-- ACESSO DOS PROFISSIONAIS ("Minha agenda")
-- ----------------------------------------------------------------------------
-- Cada profissional entra com telefone + PIN (definidos pelo dono no painel) e
-- recebe um token de sessão (30 dias). Ele só vê e altera os agendamentos e
-- bloqueios DELE. O PIN fica guardado com hash Bcrypt; o token, com SHA-256.
-- 5 PINs errados seguidos bloqueiam o acesso por 15 minutos.
-- ============================================================================
create table if not exists public.booking_staff (
  store_id        text not null references public.stores(id) on delete cascade,
  pro_id          text not null,
  phone           text not null,                 -- só dígitos
  pin_hash        text not null,
  active          boolean not null default true,
  failed_attempts int not null default 0,
  locked_until    timestamptz,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (store_id, pro_id)
);
create unique index if not exists idx_booking_staff_phone on public.booking_staff (store_id, phone);

create table if not exists public.booking_staff_sessions (
  token_hash text primary key,
  store_id   text not null,
  pro_id     text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists idx_booking_staff_sessions_pro on public.booking_staff_sessions (store_id, pro_id);

alter table public.booking_staff enable row level security;
alter table public.booking_staff_sessions enable row level security;
revoke all on public.booking_staff from anon, authenticated;
revoke all on public.booking_staff_sessions from anon, authenticated;

-- Descobre o profissional a partir do token (null = sessão inválida/expirada/acesso removido)
create or replace function public._booking_staff_pro(p_store_id text, p_token text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select s.pro_id
    from public.booking_staff_sessions s
    join public.booking_staff st on st.store_id = s.store_id and st.pro_id = s.pro_id and st.active
   where s.store_id = p_store_id
     and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
     and s.expires_at > now()
   limit 1;
$$;
revoke all on function public._booking_staff_pro(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PAINEL DO DONO: liberar / listar / remover acessos
-- ---------------------------------------------------------------------------
create or replace function public.booking_admin_staff_list(p_store_id text, p_password text)
returns table(pro_id text, phone text, active boolean, last_login_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select st.pro_id, st.phone, st.active, st.last_login_at
                 from public.booking_staff st where st.store_id = p_store_id;
end;
$$;

-- p_pin vazio/null = mantém o PIN atual (só troca o telefone)
create or replace function public.booking_admin_set_staff(p_store_id text, p_password text, p_pro_id text, p_phone text, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_pin   text := coalesce(p_pin, '');
  v_has   boolean;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if length(v_phone) < 10 or length(v_phone) > 13 then raise exception 'telefone_invalido'; end if;
  select true into v_has from public.booking_staff st where st.store_id = p_store_id and st.pro_id = p_pro_id;
  if v_pin <> '' and v_pin !~ '^\d{4,6}$' then raise exception 'pin_invalido'; end if;
  if v_pin = '' and v_has is null then raise exception 'pin_invalido'; end if;
  if exists (select 1 from public.booking_staff st where st.store_id = p_store_id and st.phone = v_phone and st.pro_id <> p_pro_id) then
    raise exception 'telefone_em_uso';
  end if;

  insert into public.booking_staff (store_id, pro_id, phone, pin_hash)
  values (p_store_id, p_pro_id, v_phone, crypt(v_pin, gen_salt('bf', 8)))
  on conflict (store_id, pro_id) do update
     set phone = excluded.phone,
         pin_hash = case when v_pin <> '' then excluded.pin_hash else public.booking_staff.pin_hash end,
         active = true, failed_attempts = 0, locked_until = null, updated_at = now();

  -- trocar o PIN derruba as sessões abertas
  if v_pin <> '' then
    delete from public.booking_staff_sessions ss where ss.store_id = p_store_id and ss.pro_id = p_pro_id;
  end if;
  return true;
end;
$$;

create or replace function public.booking_admin_remove_staff(p_store_id text, p_password text, p_pro_id text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  delete from public.booking_staff_sessions ss where ss.store_id = p_store_id and ss.pro_id = p_pro_id;
  delete from public.booking_staff st where st.store_id = p_store_id and st.pro_id = p_pro_id;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- PROFISSIONAL: entrar / sair
--   Não usa exceção nos erros para não desfazer a contagem de tentativas.
--   error: dados_invalidos | acesso_invalido | bloqueado | profissional_invalido
-- ---------------------------------------------------------------------------
create or replace function public.booking_staff_login(p_store_id text, p_phone text, p_pin text)
returns table(token text, pro_id text, pro_name text, error text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_st    public.booking_staff%rowtype;
  v_pro   jsonb;
  v_tok   text;
begin
  if length(v_phone) < 10 or coalesce(p_pin, '') !~ '^\d{4,6}$' then
    return query select null::text, null::text, null::text, 'dados_invalidos'::text; return;
  end if;

  select * into v_st from public.booking_staff st where st.store_id = p_store_id and st.phone = v_phone and st.active;
  if not found then
    return query select null::text, null::text, null::text, 'acesso_invalido'::text; return;
  end if;
  if v_st.locked_until is not null and v_st.locked_until > now() then
    return query select null::text, null::text, null::text, 'bloqueado'::text; return;
  end if;

  if crypt(p_pin, v_st.pin_hash) <> v_st.pin_hash then
    update public.booking_staff st
       set failed_attempts = case when st.failed_attempts + 1 >= 5 then 0 else st.failed_attempts + 1 end,
           locked_until    = case when st.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else st.locked_until end
     where st.store_id = v_st.store_id and st.pro_id = v_st.pro_id;
    return query select null::text, null::text, null::text, 'acesso_invalido'::text; return;
  end if;

  select e into v_pro
    from public.stores s, jsonb_array_elements(coalesce(s.config -> 'booking' -> 'pros', '[]'::jsonb)) e
   where s.id = p_store_id and e ->> 'id' = v_st.pro_id
   limit 1;
  if v_pro is null then
    return query select null::text, null::text, null::text, 'profissional_invalido'::text; return;
  end if;

  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into public.booking_staff_sessions (token_hash, store_id, pro_id, expires_at)
  values (encode(digest(v_tok, 'sha256'), 'hex'), p_store_id, v_st.pro_id, now() + interval '30 days');
  update public.booking_staff st set failed_attempts = 0, locked_until = null, last_login_at = now()
   where st.store_id = v_st.store_id and st.pro_id = v_st.pro_id;
  delete from public.booking_staff_sessions ss where ss.expires_at < now();

  return query select v_tok, v_st.pro_id, coalesce(v_pro ->> 'name', v_st.pro_id), null::text;
end;
$$;

create or replace function public.booking_staff_logout(p_store_id text, p_token text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.booking_staff_sessions s
   where s.store_id = p_store_id and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
  returning true;
$$;

-- ---------------------------------------------------------------------------
-- PROFISSIONAL: só os dados dele
-- ---------------------------------------------------------------------------
create or replace function public.booking_staff_me(p_store_id text, p_token text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$ select public._booking_staff_pro(p_store_id, p_token); $$;

create or replace function public.booking_staff_list(p_store_id text, p_token text, p_from timestamptz, p_to timestamptz)
returns setof public.bookings
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query
    select * from public.bookings b
     where b.store_id = p_store_id and b.pro_id = v_pro
       and ((b.starts_at < p_to and b.ends_at > p_from) or (b.status = 'pendente' and b.starts_at > now()))
     order by b.starts_at
     limit 500;
end;
$$;

create or replace function public.booking_staff_set_status(p_store_id text, p_token text, p_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_n int;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if p_status not in ('confirmado','recusado','cancelado','faltou','concluido') then raise exception 'status_invalido'; end if;
  begin
    update public.bookings b set status = p_status, updated_at = now()
     where b.id = p_id and b.store_id = p_store_id and b.pro_id = v_pro;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

create or replace function public.booking_staff_blocks(p_store_id text, p_token text, p_from timestamptz, p_to timestamptz)
returns setof public.booking_blocks
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query
    select * from public.booking_blocks k
     where k.store_id = p_store_id and (k.pro_id = v_pro or k.pro_id is null)
       and k.starts_at < p_to and k.ends_at > p_from
     order by k.starts_at;
end;
$$;

create or replace function public.booking_staff_add_block(p_store_id text, p_token text, p_starts_at timestamptz, p_ends_at timestamptz, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_id uuid;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if p_ends_at <= p_starts_at then raise exception 'dados_invalidos'; end if;
  insert into public.booking_blocks (store_id, pro_id, starts_at, ends_at, reason)
  values (p_store_id, v_pro, p_starts_at, p_ends_at, left(coalesce(p_reason, ''), 120))
  returning id into v_id;
  return v_id;
end;
$$;

-- Só remove bloqueios dele (os da loja inteira ficam com o dono)
create or replace function public.booking_staff_remove_block(p_store_id text, p_token text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_n int;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  delete from public.booking_blocks k where k.id = p_id and k.store_id = p_store_id and k.pro_id = v_pro;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

revoke all on function public.booking_admin_staff_list(text, text) from public;
revoke all on function public.booking_admin_set_staff(text, text, text, text, text) from public;
revoke all on function public.booking_admin_remove_staff(text, text, text) from public;
revoke all on function public.booking_staff_login(text, text, text) from public;
revoke all on function public.booking_staff_logout(text, text) from public;
revoke all on function public.booking_staff_me(text, text) from public;
revoke all on function public.booking_staff_list(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_staff_set_status(text, text, uuid, text) from public;
revoke all on function public.booking_staff_blocks(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_staff_add_block(text, text, timestamptz, timestamptz, text) from public;
revoke all on function public.booking_staff_remove_block(text, text, uuid) from public;

grant execute on function public.booking_admin_staff_list(text, text) to anon, authenticated;
grant execute on function public.booking_admin_set_staff(text, text, text, text, text) to anon, authenticated;
grant execute on function public.booking_admin_remove_staff(text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_login(text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_logout(text, text) to anon, authenticated;
grant execute on function public.booking_staff_me(text, text) to anon, authenticated;
grant execute on function public.booking_staff_list(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_staff_set_status(text, text, uuid, text) to anon, authenticated;
grant execute on function public.booking_staff_blocks(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_staff_add_block(text, text, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.booking_staff_remove_block(text, text, uuid) to anon, authenticated;

-- ============================================================================
-- RECEBIMENTOS, CHAVE PIX E COMISSÃO POR PROFISSIONAL
-- ----------------------------------------------------------------------------
--   • bookings.price          → o preço do serviço fica guardado em cada agendamento.
--   • booking_pro_settings    → chave PIX e % de comissão de cada profissional.
--   • booking_payments        → cada recebimento lançado (valor, forma, quem lançou).
--   • O profissional só vê e lança o que é dele; o dono vê e corrige tudo.
-- Recebimento é confirmado à mão: o profissional (ou o dono) marca que recebeu.
-- ============================================================================
-- ---------------------------------------------------------------------------
-- Preço guardado no agendamento
-- ---------------------------------------------------------------------------
alter table public.bookings add column if not exists price numeric(10,2);

-- Agendamentos antigos: usa o preço atual do serviço (só onde ainda está vazio)
update public.bookings b
   set price = nullif(round((e ->> 'price')::numeric, 2), 0)
  from public.stores s, jsonb_array_elements(coalesce(s.config -> 'booking' -> 'services', '[]'::jsonb)) e
 where b.price is null
   and s.id = b.store_id
   and e ->> 'id' = b.service_id
   and coalesce(e ->> 'price', '') ~ '^\d+(\.\d+)?$';

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
-- Chave PIX e comissão de cada profissional. Fica fora de stores.config porque
-- a configuração da loja é pública (a página lê) e a chave PIX pode ser CPF/telefone.
create table if not exists public.booking_pro_settings (
  store_id       text not null references public.stores(id) on delete cascade,
  pro_id         text not null,
  pix_key        text,
  pix_key_type   text check (pix_key_type in ('cpf','cnpj','email','telefone','aleatoria')),
  pix_name       text,                     -- nome de quem recebe (vai no PIX copia e cola)
  pix_city       text,
  commission_pct numeric(5,2) not null default 0 check (commission_pct >= 0 and commission_pct <= 100),
  updated_at     timestamptz not null default now(),
  primary key (store_id, pro_id)
);

-- Cada recebimento lançado num atendimento. Um atendimento pode ter mais de um
-- (ex.: parte no PIX, parte em dinheiro). A comissão é copiada na hora do
-- lançamento: mudar a % depois não reescreve o passado.
create table if not exists public.booking_payments (
  id             uuid primary key default gen_random_uuid(),
  store_id       text not null references public.stores(id) on delete cascade,
  booking_id     uuid not null references public.bookings(id) on delete cascade,
  pro_id         text not null,
  amount         numeric(10,2) not null check (amount > 0 and amount <= 100000),
  method         text not null check (method in ('pix','dinheiro','debito','credito','outro')),
  note           text,
  commission_pct numeric(5,2) not null default 0,
  created_by     text not null check (created_by in ('pro','dono')),
  paid_at        timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create index if not exists idx_booking_payments_booking on public.booking_payments (store_id, booking_id);
create index if not exists idx_booking_payments_pro on public.booking_payments (store_id, pro_id, paid_at);

alter table public.booking_pro_settings enable row level security;
alter table public.booking_payments enable row level security;
revoke all on public.booking_pro_settings from anon, authenticated;
revoke all on public.booking_payments from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funções internas (só chamadas pelas funções abaixo)
-- ---------------------------------------------------------------------------
-- Lança um recebimento. p_pro = null → dono (qualquer profissional); senão só os desse profissional.
-- Erros: nao_encontrado, status_invalido, valor_invalido, forma_invalida
create or replace function public._booking_pay(
  p_store_id text, p_pro text, p_booking_id uuid, p_amount numeric, p_method text, p_note text, p_complete boolean, p_by text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_b   public.bookings%rowtype;
  v_pct numeric(5,2);
  v_id  uuid;
begin
  select * into v_b from public.bookings b
   where b.id = p_booking_id and b.store_id = p_store_id and (p_pro is null or b.pro_id = p_pro)
   for update;
  if not found then raise exception 'nao_encontrado'; end if;
  if v_b.status not in ('confirmado','concluido','faltou') then raise exception 'status_invalido'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000 then raise exception 'valor_invalido'; end if;
  if coalesce(p_method, '') not in ('pix','dinheiro','debito','credito','outro') then raise exception 'forma_invalida'; end if;

  select ps.commission_pct into v_pct from public.booking_pro_settings ps
   where ps.store_id = p_store_id and ps.pro_id = v_b.pro_id;

  insert into public.booking_payments (store_id, booking_id, pro_id, amount, method, note, commission_pct, created_by)
  values (p_store_id, v_b.id, v_b.pro_id, round(p_amount, 2), p_method, nullif(left(trim(coalesce(p_note, '')), 120), ''),
          coalesce(v_pct, 0), p_by)
  returning id into v_id;

  -- "Atendido e recebido" num toque só
  if coalesce(p_complete, false) and v_b.status = 'confirmado' then
    update public.bookings b set status = 'concluido', updated_at = now() where b.id = v_b.id;
  end if;
  return v_id;
end;
$$;
revoke all on function public._booking_pay(text, text, uuid, numeric, text, text, boolean, text) from public, anon, authenticated;

-- Recebimentos dos atendimentos marcados no período (pela data do atendimento)
create or replace function public._booking_payments(p_store_id text, p_pro text, p_from timestamptz, p_to timestamptz)
returns table(id uuid, booking_id uuid, pro_id text, amount numeric, method text, note text,
              commission_pct numeric, created_by text, paid_at timestamptz)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select p.id, p.booking_id, p.pro_id, p.amount, p.method, p.note, p.commission_pct, p.created_by, p.paid_at
    from public.booking_payments p
    join public.bookings b on b.id = p.booking_id
   where p.store_id = p_store_id
     and (p_pro is null or p.pro_id = p_pro)
     and b.starts_at < p_to and b.ends_at > p_from
     and p_to <= p_from + interval '400 days'
   order by p.paid_at
   limit 5000;
$$;
revoke all on function public._booking_payments(text, text, timestamptz, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PROFISSIONAL ("Minha agenda"): só os dados dele
-- ---------------------------------------------------------------------------
create or replace function public.booking_staff_pay(
  p_store_id text, p_token text, p_booking_id uuid, p_amount numeric, p_method text, p_note text, p_complete boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return public._booking_pay(p_store_id, v_pro, p_booking_id, p_amount, p_method, p_note, p_complete, 'pro');
end;
$$;

-- O profissional só desfaz o que ele mesmo lançou, e até 24 h depois. O resto, só o dono.
create or replace function public.booking_staff_unpay(p_store_id text, p_token text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_n int;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  delete from public.booking_payments p
   where p.id = p_id and p.store_id = p_store_id and p.pro_id = v_pro
     and p.created_by = 'pro' and p.created_at > now() - interval '24 hours';
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'nao_permitido'; end if;
  return true;
end;
$$;

create or replace function public.booking_staff_payments(p_store_id text, p_token text, p_from timestamptz, p_to timestamptz)
returns table(id uuid, booking_id uuid, pro_id text, amount numeric, method text, note text,
              commission_pct numeric, created_by text, paid_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query select * from public._booking_payments(p_store_id, v_pro, p_from, p_to);
end;
$$;

create or replace function public.booking_staff_settings(p_store_id text, p_token text)
returns table(pix_key text, pix_key_type text, pix_name text, pix_city text, commission_pct numeric)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query select ps.pix_key, ps.pix_key_type, ps.pix_name, ps.pix_city, ps.commission_pct
                 from public.booking_pro_settings ps where ps.store_id = p_store_id and ps.pro_id = v_pro;
end;
$$;

-- O profissional cuida da própria chave PIX; a comissão só o dono muda.
create or replace function public.booking_staff_set_pix(
  p_store_id text, p_token text, p_key text, p_key_type text, p_name text, p_city text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if nullif(trim(coalesce(p_key, '')), '') is not null
     and coalesce(p_key_type, '') not in ('cpf','cnpj','email','telefone','aleatoria') then
    raise exception 'dados_invalidos';
  end if;
  insert into public.booking_pro_settings (store_id, pro_id, pix_key, pix_key_type, pix_name, pix_city)
  values (p_store_id, v_pro, nullif(left(trim(coalesce(p_key, '')), 77), ''),
          case when nullif(trim(coalesce(p_key, '')), '') is null then null else p_key_type end,
          nullif(left(trim(coalesce(p_name, '')), 25), ''), nullif(left(trim(coalesce(p_city, '')), 15), ''))
  on conflict (store_id, pro_id) do update
     set pix_key = excluded.pix_key, pix_key_type = excluded.pix_key_type,
         pix_name = excluded.pix_name, pix_city = excluded.pix_city, updated_at = now();
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- PAINEL DO DONO (senha da loja ou do admin): todos os profissionais
-- ---------------------------------------------------------------------------
create or replace function public.booking_admin_pay(
  p_store_id text, p_password text, p_booking_id uuid, p_amount numeric, p_method text, p_note text, p_complete boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return public._booking_pay(p_store_id, null, p_booking_id, p_amount, p_method, p_note, p_complete, 'dono');
end;
$$;

create or replace function public.booking_admin_unpay(p_store_id text, p_password text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  delete from public.booking_payments p where p.id = p_id and p.store_id = p_store_id;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

create or replace function public.booking_admin_payments(p_store_id text, p_password text, p_from timestamptz, p_to timestamptz)
returns table(id uuid, booking_id uuid, pro_id text, amount numeric, method text, note text,
              commission_pct numeric, created_by text, paid_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select * from public._booking_payments(p_store_id, null, p_from, p_to);
end;
$$;

create or replace function public.booking_admin_pro_settings(p_store_id text, p_password text)
returns table(pro_id text, pix_key text, pix_key_type text, pix_name text, pix_city text, commission_pct numeric)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select ps.pro_id, ps.pix_key, ps.pix_key_type, ps.pix_name, ps.pix_city, ps.commission_pct
                 from public.booking_pro_settings ps where ps.store_id = p_store_id;
end;
$$;

create or replace function public.booking_admin_set_pro_settings(
  p_store_id text, p_password text, p_pro_id text,
  p_key text, p_key_type text, p_name text, p_city text, p_commission_pct numeric
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if coalesce(p_pro_id, '') = '' then raise exception 'dados_invalidos'; end if;
  if nullif(trim(coalesce(p_key, '')), '') is not null
     and coalesce(p_key_type, '') not in ('cpf','cnpj','email','telefone','aleatoria') then
    raise exception 'dados_invalidos';
  end if;
  if p_commission_pct is not null and (p_commission_pct < 0 or p_commission_pct > 100) then
    raise exception 'comissao_invalida';
  end if;
  insert into public.booking_pro_settings (store_id, pro_id, pix_key, pix_key_type, pix_name, pix_city, commission_pct)
  values (p_store_id, p_pro_id, nullif(left(trim(coalesce(p_key, '')), 77), ''),
          case when nullif(trim(coalesce(p_key, '')), '') is null then null else p_key_type end,
          nullif(left(trim(coalesce(p_name, '')), 25), ''), nullif(left(trim(coalesce(p_city, '')), 15), ''),
          round(coalesce(p_commission_pct, 0), 2))
  on conflict (store_id, pro_id) do update
     set pix_key = excluded.pix_key, pix_key_type = excluded.pix_key_type,
         pix_name = excluded.pix_name, pix_city = excluded.pix_city,
         commission_pct = excluded.commission_pct, updated_at = now();
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------
revoke all on function public.booking_staff_pay(text, text, uuid, numeric, text, text, boolean) from public;
revoke all on function public.booking_staff_unpay(text, text, uuid) from public;
revoke all on function public.booking_staff_payments(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_staff_settings(text, text) from public;
revoke all on function public.booking_staff_set_pix(text, text, text, text, text, text) from public;
revoke all on function public.booking_admin_pay(text, text, uuid, numeric, text, text, boolean) from public;
revoke all on function public.booking_admin_unpay(text, text, uuid) from public;
revoke all on function public.booking_admin_payments(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_admin_pro_settings(text, text) from public;
revoke all on function public.booking_admin_set_pro_settings(text, text, text, text, text, text, text, numeric) from public;

grant execute on function public.booking_staff_pay(text, text, uuid, numeric, text, text, boolean) to anon, authenticated;
grant execute on function public.booking_staff_unpay(text, text, uuid) to anon, authenticated;
grant execute on function public.booking_staff_payments(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_staff_settings(text, text) to anon, authenticated;
grant execute on function public.booking_staff_set_pix(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.booking_admin_pay(text, text, uuid, numeric, text, text, boolean) to anon, authenticated;
grant execute on function public.booking_admin_unpay(text, text, uuid) to anon, authenticated;
grant execute on function public.booking_admin_payments(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_admin_pro_settings(text, text) to anon, authenticated;
grant execute on function public.booking_admin_set_pro_settings(text, text, text, text, text, text, text, numeric) to anon, authenticated;

-- ============================================================================
-- O PROFISSIONAL (E O DONO) MARCAM HORÁRIO PARA O CLIENTE
-- ----------------------------------------------------------------------------
-- Para quando o cliente pede pelo WhatsApp, por telefone ou chega na hora:
--   • o horário já entra confirmado (não passa por "Aguardando");
--   • vale fora do horário de atendimento e sem a antecedência mínima da página;
--   • pode ser até 7 dias para trás, para anotar quem já foi atendido e receber;
--   • não deixa marcar em cima de outro horário nem de um bloqueio;
--   • telefone do cliente é opcional.
-- ============================================================================

set search_path = public, extensions;

-- Quem marcou: 'cliente' (pela página), 'pro' (Minha agenda) ou 'dono' (painel)
alter table public.bookings add column if not exists created_by text not null default 'cliente';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_created_by_check') then
    alter table public.bookings add constraint bookings_created_by_check check (created_by in ('cliente','pro','dono'));
  end if;
end $$;

-- Erros: servico_invalido, profissional_invalido, dados_invalidos, fora_do_prazo,
--        horario_bloqueado, horario_ocupado
create or replace function public._booking_manual(
  p_store_id text, p_pro_id text, p_service_id text, p_starts_at timestamptz,
  p_name text, p_phone text, p_by text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cfg     jsonb;
  v_svc     jsonb;
  v_pro     jsonb;
  v_minutes int;
  v_end     timestamptz;
  v_phone   text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name    text := left(trim(coalesce(p_name, '')), 80);
  v_price   numeric(10,2);
  v_id      uuid;
begin
  select s.config -> 'booking' into v_cfg from public.stores s where s.id = p_store_id;
  if v_cfg is null then raise exception 'servico_invalido'; end if;

  select e into v_svc from jsonb_array_elements(coalesce(v_cfg -> 'services', '[]'::jsonb)) e
   where e ->> 'id' = p_service_id limit 1;
  if v_svc is null then raise exception 'servico_invalido'; end if;
  v_minutes := greatest(5, coalesce((v_svc ->> 'minutes')::int, 30));
  if coalesce(v_svc ->> 'price', '') ~ '^\d+(\.\d+)?$' then
    v_price := nullif(round((v_svc ->> 'price')::numeric, 2), 0);
  end if;

  select e into v_pro from jsonb_array_elements(coalesce(v_cfg -> 'pros', '[]'::jsonb)) e
   where e ->> 'id' = p_pro_id limit 1;
  if v_pro is null then raise exception 'profissional_invalido'; end if;

  if length(v_name) < 2 or (v_phone <> '' and (length(v_phone) < 10 or length(v_phone) > 13)) then
    raise exception 'dados_invalidos';
  end if;

  if p_starts_at is null or p_starts_at < now() - interval '7 days' or p_starts_at > now() + interval '366 days' then
    raise exception 'fora_do_prazo';
  end if;
  v_end := p_starts_at + make_interval(mins => v_minutes);

  if exists (select 1 from public.booking_blocks k
              where k.store_id = p_store_id
                and (k.pro_id is null or k.pro_id = p_pro_id)
                and k.starts_at < v_end and k.ends_at > p_starts_at) then
    raise exception 'horario_bloqueado';
  end if;

  begin
    insert into public.bookings (store_id, pro_id, pro_name, service_id, service_name, starts_at, ends_at,
                                 customer_name, customer_phone, code, status, price, created_by)
    values (p_store_id, p_pro_id, coalesce(v_pro ->> 'name', p_pro_id), p_service_id,
            coalesce(v_svc ->> 'name', p_service_id), p_starts_at, v_end, v_name, v_phone,
            lpad((floor(random() * 10000))::int::text, 4, '0'), 'confirmado', v_price, p_by)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  return v_id;
end;
$$;
revoke all on function public._booking_manual(text, text, text, timestamptz, text, text, text) from public, anon, authenticated;

-- Profissional: só na agenda dele
create or replace function public.booking_staff_create(
  p_store_id text, p_token text, p_service_id text, p_starts_at timestamptz, p_name text, p_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return public._booking_manual(p_store_id, v_pro, p_service_id, p_starts_at, p_name, p_phone, 'pro');
end;
$$;

-- Dono: em qualquer profissional
create or replace function public.booking_admin_create(
  p_store_id text, p_password text, p_pro_id text, p_service_id text, p_starts_at timestamptz, p_name text, p_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return public._booking_manual(p_store_id, p_pro_id, p_service_id, p_starts_at, p_name, p_phone, 'dono');
end;
$$;

revoke all on function public.booking_staff_create(text, text, text, timestamptz, text, text) from public;
revoke all on function public.booking_admin_create(text, text, text, text, timestamptz, text, text) from public;
grant execute on function public.booking_staff_create(text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.booking_admin_create(text, text, text, text, timestamptz, text, text) to anon, authenticated;

-- ============================================================================
-- CLIENTES (digitou o telefone, já puxa o nome)
-- ----------------------------------------------------------------------------
-- O cadastro de clientes sai dos próprios agendamentos: todo mundo que já marcou
-- (pela página, pelo profissional ou pelo painel) vira cliente da loja, com o nome
-- do último agendamento. Não tem tabela nova para manter.
--
-- Busca: com 4 números ou mais procura pelo telefone; senão, pelo nome.
-- Busca vazia lista todos os clientes (os mais recentes primeiro).
-- ============================================================================

set search_path = public, extensions;

create index if not exists idx_bookings_store_phone on public.bookings (store_id, customer_phone);

drop function if exists public._booking_clients(text, text);
drop function if exists public.booking_staff_clients(text, text, text);
drop function if exists public.booking_admin_clients(text, text, text);

create or replace function public._booking_clients(p_store_id text, p_q text, p_limit int)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with q as (
    select regexp_replace(coalesce(p_q, ''), '\D', '', 'g') as d,
           lower(trim(coalesce(p_q, ''))) as t
  ), c as (
    select b.customer_phone as phone,
           (array_agg(b.customer_name order by b.created_at desc))[1] as name,
           count(*) filter (where b.status = 'concluido')::int as visits,
           max(b.starts_at) filter (where b.status = 'concluido') as last_at,
           min(b.starts_at) filter (where b.starts_at > now() and b.status in ('pendente','confirmado')) as next_at,
           max(b.created_at) as recent
      from public.bookings b
     where b.store_id = p_store_id and b.customer_phone <> ''
     group by b.customer_phone
  )
  select c.phone, c.name, c.visits, c.last_at, c.next_at
    from c, q
   where (length(q.d) >= 4 and (c.phone like '%' || q.d || '%'))
      or (length(q.d) < 4 and length(q.t) >= 2 and lower(c.name) like '%' || q.t || '%')
      or q.t = ''
   order by (c.phone = q.d) desc, c.recent desc
   limit least(greatest(coalesce(p_limit, 8), 1), 500);
$$;
revoke all on function public._booking_clients(text, text, int) from public, anon, authenticated;

create or replace function public.booking_staff_clients(p_store_id text, p_token text, p_q text, p_limit int default 8)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if public._booking_staff_pro(p_store_id, p_token) is null then raise exception 'sessao_invalida'; end if;
  return query select * from public._booking_clients(p_store_id, p_q, p_limit);
end;
$$;

create or replace function public.booking_admin_clients(p_store_id text, p_password text, p_q text, p_limit int default 8)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select * from public._booking_clients(p_store_id, p_q, p_limit);
end;
$$;

revoke all on function public.booking_staff_clients(text, text, text, int) from public;
revoke all on function public.booking_admin_clients(text, text, text, int) from public;
grant execute on function public.booking_staff_clients(text, text, text, int) to anon, authenticated;
grant execute on function public.booking_admin_clients(text, text, text, int) to anon, authenticated;

-- ============================================================================
-- FICHA DO CLIENTE, CLIENTES SUMIDOS E AVISOS COM O APP FECHADO
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Observações do cliente (alergia, preferência...). Uma por cliente, da loja toda.
-- ---------------------------------------------------------------------------
create table if not exists public.booking_client_notes (
  store_id   text not null references public.stores(id) on delete cascade,
  phone      text not null,
  note       text not null default '',
  updated_by text,
  updated_at timestamptz not null default now(),
  primary key (store_id, phone)
);
alter table public.booking_client_notes enable row level security;
revoke all on public.booking_client_notes from anon, authenticated;

-- Ficha: totais, últimos 30 horários e observação.
-- p_pro = null → dono (a loja toda); senão só os horários desse profissional.
create or replace function public._booking_client_card(p_store_id text, p_pro text, p_phone text)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  with b as (
    select b.* from public.bookings b
     where b.store_id = p_store_id
       and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
       and b.customer_phone <> ''
       and (p_pro is null or b.pro_id = p_pro)
  ), paid as (
    select p.booking_id, sum(p.amount) as amount
      from public.booking_payments p
     where p.store_id = p_store_id and p.booking_id in (select id from b)
     group by p.booking_id
  )
  select jsonb_build_object(
    'phone',   regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'),
    'name',    (select b.customer_name from b order by b.created_at desc limit 1),
    'visits',  (select count(*) from b where b.status = 'concluido'),
    'faltas',  (select count(*) from b where b.status = 'faltou'),
    'cancels', (select count(*) from b where b.status = 'cancelado'),
    'spent',   coalesce((select sum(amount) from paid), 0),
    'first_at',(select min(b.starts_at) from b where b.status = 'concluido'),
    'last_at', (select max(b.starts_at) from b where b.status = 'concluido'),
    'next_at', (select min(b.starts_at) from b where b.starts_at > now() and b.status in ('pendente','confirmado')),
    'note',    (select n.note from public.booking_client_notes n
                 where n.store_id = p_store_id and n.phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')),
    'history', coalesce((select jsonb_agg(h order by h.starts_at desc) from (
                 select b.id, b.starts_at, b.service_name, b.pro_name, b.status, b.price,
                        coalesce(paid.amount, 0) as paid
                   from b left join paid on paid.booking_id = b.id
                  order by b.starts_at desc limit 30) h), '[]'::jsonb)
  );
$$;
revoke all on function public._booking_client_card(text, text, text) from public, anon, authenticated;

create or replace function public._booking_client_note(p_store_id text, p_phone text, p_note text, p_by text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_note  text := left(trim(coalesce(p_note, '')), 500);
begin
  if length(v_phone) < 8 then raise exception 'dados_invalidos'; end if;
  if not exists (select 1 from public.bookings b where b.store_id = p_store_id and b.customer_phone = v_phone) then
    raise exception 'nao_encontrado';
  end if;
  if v_note = '' then
    delete from public.booking_client_notes n where n.store_id = p_store_id and n.phone = v_phone;
  else
    insert into public.booking_client_notes (store_id, phone, note, updated_by, updated_at)
    values (p_store_id, v_phone, v_note, p_by, now())
    on conflict (store_id, phone) do update set note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
  end if;
  return true;
end;
$$;
revoke all on function public._booking_client_note(text, text, text, text) from public, anon, authenticated;

create or replace function public.booking_staff_client_card(p_store_id text, p_token text, p_phone text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return public._booking_client_card(p_store_id, v_pro, p_phone);
end;
$$;

create or replace function public.booking_admin_client_card(p_store_id text, p_password text, p_phone text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return public._booking_client_card(p_store_id, null, p_phone);
end;
$$;

create or replace function public.booking_staff_client_note(p_store_id text, p_token text, p_phone text, p_note text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return public._booking_client_note(p_store_id, p_phone, p_note, v_pro);
end;
$$;

create or replace function public.booking_admin_client_note(p_store_id text, p_password text, p_phone text, p_note text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return public._booking_client_note(p_store_id, p_phone, p_note, 'dono');
end;
$$;

revoke all on function public.booking_staff_client_card(text, text, text) from public;
revoke all on function public.booking_admin_client_card(text, text, text) from public;
revoke all on function public.booking_staff_client_note(text, text, text, text) from public;
revoke all on function public.booking_admin_client_note(text, text, text, text) from public;
grant execute on function public.booking_staff_client_card(text, text, text) to anon, authenticated;
grant execute on function public.booking_admin_client_card(text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_client_note(text, text, text, text) to anon, authenticated;
grant execute on function public.booking_admin_client_note(text, text, text, text) to anon, authenticated;

-- Excluir cliente também apaga a observação dele
create or replace function public.booking_admin_delete_client(p_store_id text, p_password text, p_phone text)
returns int
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if length(v_phone) < 8 then raise exception 'dados_invalidos'; end if;
  if exists (select 1 from public.bookings b
              where b.store_id = p_store_id and b.customer_phone = v_phone
                and b.status in ('pendente','confirmado') and b.starts_at > now()) then
    raise exception 'tem_horario';
  end if;
  update public.bookings b
     set customer_name = 'Cliente removido', customer_phone = '', updated_at = now()
   where b.store_id = p_store_id and b.customer_phone = v_phone;
  get diagnostics v_n = row_count;
  delete from public.booking_client_notes n where n.store_id = p_store_id and n.phone = v_phone;
  return v_n;
end;
$$;
revoke all on function public.booking_admin_delete_client(text, text, text) from public;
grant execute on function public.booking_admin_delete_client(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Clientes sumidos: o último atendimento foi há mais de p_days dias e não têm
-- nada marcado na loja. Profissional vê só quem ele atendeu por último.
-- ---------------------------------------------------------------------------
create or replace function public._booking_missing(p_store_id text, p_pro text, p_days int)
returns table(phone text, name text, visits int, last_at timestamptz, last_service text, last_pro text)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with c as (
    select b.customer_phone as phone,
           (array_agg(b.customer_name order by b.starts_at desc))[1] as name,
           count(*)::int as visits,
           max(b.starts_at) as last_at,
           (array_agg(b.service_name order by b.starts_at desc))[1] as last_service,
           (array_agg(b.pro_id order by b.starts_at desc))[1] as last_pro
      from public.bookings b
     where b.store_id = p_store_id and b.customer_phone <> '' and b.status = 'concluido'
     group by b.customer_phone
  )
  select c.phone, c.name, c.visits, c.last_at, c.last_service, c.last_pro
    from c
   where c.last_at < now() - make_interval(days => least(greatest(coalesce(p_days, 30), 7), 365))
     and (p_pro is null or c.last_pro = p_pro)
     and not exists (select 1 from public.bookings f
                      where f.store_id = p_store_id and f.customer_phone = c.phone
                        and f.status in ('pendente','confirmado') and f.starts_at > now())
   order by c.visits desc, c.last_at desc
   limit 300;
$$;
revoke all on function public._booking_missing(text, text, int) from public, anon, authenticated;

create or replace function public.booking_staff_missing(p_store_id text, p_token text, p_days int default 30)
returns table(phone text, name text, visits int, last_at timestamptz, last_service text, last_pro text)
language plpgsql stable security definer set search_path = public, extensions as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query select * from public._booking_missing(p_store_id, v_pro, p_days);
end;
$$;

create or replace function public.booking_admin_missing(p_store_id text, p_password text, p_days int default 30)
returns table(phone text, name text, visits int, last_at timestamptz, last_service text, last_pro text)
language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select * from public._booking_missing(p_store_id, null, p_days);
end;
$$;
revoke all on function public.booking_staff_missing(text, text, int) from public;
revoke all on function public.booking_admin_missing(text, text, int) from public;
grant execute on function public.booking_staff_missing(text, text, int) to anon, authenticated;
grant execute on function public.booking_admin_missing(text, text, int) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Avisos com o app fechado (Web Push)
-- Cada celular do profissional que ativou os avisos guarda aqui o endereço de push.
-- Quem envia é a função /api/push do site (com a chave service_role); ninguém de
-- fora lê esta tabela.
-- ---------------------------------------------------------------------------
create table if not exists public.booking_push_subs (
  endpoint   text primary key,
  store_id   text not null references public.stores(id) on delete cascade,
  pro_id     text not null,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_booking_push_subs_pro on public.booking_push_subs (store_id, pro_id);

-- Um aviso por horário e por tipo: chamar /api/push duas vezes não avisa duas vezes
create table if not exists public.booking_push_sent (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  kind       text not null,
  sent_at    timestamptz not null default now(),
  primary key (booking_id, kind)
);
alter table public.booking_push_subs enable row level security;
alter table public.booking_push_sent enable row level security;
revoke all on public.booking_push_subs from anon, authenticated;
revoke all on public.booking_push_sent from anon, authenticated;

create or replace function public.booking_staff_push_sub(p_store_id text, p_token text, p_endpoint text, p_p256dh text, p_auth text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if coalesce(p_endpoint, '') !~ '^https://\S+$' or length(p_endpoint) > 1000 or length(coalesce(p_p256dh, '')) not between 40 and 200
     or length(coalesce(p_auth, '')) not between 10 and 100 then
    raise exception 'dados_invalidos';
  end if;
  insert into public.booking_push_subs (endpoint, store_id, pro_id, p256dh, auth)
  values (p_endpoint, p_store_id, v_pro, p_p256dh, p_auth)
  on conflict (endpoint) do update set store_id = excluded.store_id, pro_id = excluded.pro_id,
    p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  -- No máximo 10 aparelhos por profissional: os mais antigos saem
  delete from public.booking_push_subs s
   where s.store_id = p_store_id and s.pro_id = v_pro
     and s.endpoint not in (select s2.endpoint from public.booking_push_subs s2
                             where s2.store_id = p_store_id and s2.pro_id = v_pro
                             order by s2.created_at desc limit 10);
  return true;
end;
$$;

create or replace function public.booking_staff_push_unsub(p_store_id text, p_token text, p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  delete from public.booking_push_subs s where s.endpoint = p_endpoint and s.store_id = p_store_id and s.pro_id = v_pro;
  return true;
end;
$$;
revoke all on function public.booking_staff_push_sub(text, text, text, text, text) from public;
revoke all on function public.booking_staff_push_unsub(text, text, text) from public;
grant execute on function public.booking_staff_push_sub(text, text, text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_push_unsub(text, text, text) to anon, authenticated;

-- Usada só pela /api/push (service_role). Confere se o horário é recente de verdade,
-- marca como avisado e devolve para quem mandar. p_kind: 'novo' ou 'cancelado'.
create or replace function public.booking_push_claim(p_booking_id uuid, p_kind text)
returns table(endpoint text, p256dh text, auth text, store_id text, pro_id text,
              customer_name text, service_name text, starts_at timestamptz, status text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_b public.bookings%rowtype; v_n int;
begin
  select * into v_b from public.bookings b where b.id = p_booking_id;
  if not found then return; end if;
  if p_kind = 'novo' then
    if v_b.created_at < now() - interval '15 minutes' or v_b.status not in ('pendente','confirmado') then return; end if;
  elsif p_kind = 'cancelado' then
    if v_b.updated_at < now() - interval '15 minutes' or v_b.status <> 'cancelado' then return; end if;
  else
    return;
  end if;
  insert into public.booking_push_sent (booking_id, kind) values (v_b.id, p_kind) on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then return; end if;
  return query
    select s.endpoint, s.p256dh, s.auth, v_b.store_id, v_b.pro_id, v_b.customer_name, v_b.service_name, v_b.starts_at, v_b.status
      from public.booking_push_subs s
     where s.store_id = v_b.store_id and s.pro_id = v_b.pro_id;
end;
$$;

-- Aparelho que desinstalou o app ou desativou os avisos: sai da lista
create or replace function public.booking_push_drop(p_endpoint text)
returns void
language sql
security definer
set search_path = public, extensions
as $$ delete from public.booking_push_subs s where s.endpoint = p_endpoint; $$;

revoke all on function public.booking_push_claim(uuid, text) from public, anon, authenticated;
revoke all on function public.booking_push_drop(text) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.booking_push_claim(uuid, text) to service_role;
    grant execute on function public.booking_push_drop(text) to service_role;
  end if;
end $$;

notify pgrst, 'reload schema';
