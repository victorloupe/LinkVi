-- ============================================================================
-- LinksVi — Agenda: recebimentos, chave PIX e comissão por profissional
-- ============================================================================
-- Rode este arquivo inteiro no Supabase (SQL Editor → New query → Run), DEPOIS do
-- supabase_agenda.sql. Pode rodar mais de uma vez (idempotente).
--
-- O QUE FAZ:
--   • bookings.price          → o preço do serviço fica guardado em cada agendamento.
--   • booking_pro_settings    → chave PIX e % de comissão de cada profissional.
--   • booking_payments        → cada recebimento lançado (valor, forma, quem lançou).
--   • O profissional só vê e lança o que é dele (pelo token da "Minha agenda");
--     o dono vê e corrige tudo (senha da loja).
--   • Nada disso pode ser lido direto pela chave pública: só pelas funções abaixo.
--
-- Recebimento é confirmado à mão: o profissional (ou o dono) marca que recebeu.
-- ============================================================================

set search_path = public, extensions;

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

-- Mesma função do supabase_agenda.sql, agora guardando o preço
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

notify pgrst, 'reload schema';
