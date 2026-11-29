-- ============================================================================
-- CLIQUES ANTIGOS → CÓDIGO FIXO DE CADA BOTÃO
-- ----------------------------------------------------------------------------
-- Cliques antigos foram gravados pela POSIÇÃO do botão ("0", "1", "2"...).
-- Se a ordem dos links mudar, eles passariam a contar para outro botão.
-- Este script troca a posição pelo código fixo (id) do botão que está hoje
-- naquela posição, somando com os cliques que já estiverem nesse código.
--
-- • Faz uma cópia de segurança antes (store_daily_stats_backup_cliques).
-- • Só mexe em chaves numéricas que tenham um botão com id naquela posição;
--   o resto (ex.: "social_instagram") fica como está.
-- • Pode rodar mais de uma vez sem duplicar nada.
-- Rode o arquivo inteiro no SQL Editor do Supabase.
-- ============================================================================

-- 1) Cópia de segurança (só cria na primeira vez)
create table if not exists public.store_daily_stats_backup_cliques as
  select * from public.store_daily_stats;
alter table public.store_daily_stats_backup_cliques enable row level security;

-- 2) Migração
with posicoes as (
  select s.id as store_id,
         (t.ord - 1)::text as posicao,
         t.l ->> 'id' as link_id
  from public.stores s,
       jsonb_array_elements(coalesce(s.config -> 'links', '[]'::jsonb)) with ordinality as t(l, ord)
  where coalesce(t.l ->> 'id', '') <> ''
),
novos as (
  select d.store_id, d.date,
         jsonb_object_agg(x.chave, x.total) as clicks
  from public.store_daily_stats d
  cross join lateral (
    select coalesce(p.link_id, c.key) as chave,
           sum(case when c.value ~ '^-?[0-9]+$' then c.value::int else 0 end) as total
    from jsonb_each_text(d.clicks) c
    left join posicoes p on p.store_id = d.store_id and p.posicao = c.key
    group by 1
  ) x
  where exists (
    select 1 from jsonb_each_text(d.clicks) c
    join posicoes p on p.store_id = d.store_id and p.posicao = c.key
  )
  group by d.store_id, d.date
)
update public.store_daily_stats d
set clicks = n.clicks
from novos n
where d.store_id = n.store_id and d.date = n.date;

-- 3) Conferência: cliques por código, já com o nome do botão
select c.key as codigo, sum(c.value::int) as total,
       coalesce((select t.l ->> 'label'
                 from public.stores s, jsonb_array_elements(s.config -> 'links') t(l)
                 where s.id = 'rrestofados' and t.l ->> 'id' = c.key), '(sem botão)') as botao
from public.store_daily_stats d, jsonb_each_text(d.clicks) c
where d.store_id = 'rrestofados'
group by c.key
order by total desc;
