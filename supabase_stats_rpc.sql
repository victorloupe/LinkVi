-- ============================================================================
-- ESTATÍSTICAS: leitura pelo painel via função (não depende de RLS/políticas)
-- ----------------------------------------------------------------------------
-- A leitura direta de store_daily_stats pela API voltava sempre vazia ([]).
-- Esta função roda com os direitos do dono (security definer) e devolve só as
-- métricas diárias da loja pedida — os mesmos dados que a página pública já
-- grava. Rode este arquivo inteiro no SQL Editor do Supabase.
-- ============================================================================

create or replace function public.get_store_daily_stats(p_store_id text, p_limit int default 400)
returns table (date date, views int, clicks jsonb, sources jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select s.date, s.views, s.clicks, s.sources
  from public.store_daily_stats s
  where s.store_id = p_store_id
  order by s.date desc
  limit least(greatest(coalesce(p_limit, 400), 1), 1000);
$$;

revoke all on function public.get_store_daily_stats(text, int) from public;
grant execute on function public.get_store_daily_stats(text, int) to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve listar os últimos dias da loja
select * from public.get_store_daily_stats('rrestofados', 5);
