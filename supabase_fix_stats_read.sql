-- ============================================================================
-- CORREÇÃO: estatísticas não aparecem no painel
-- ----------------------------------------------------------------------------
-- A tabela store_daily_stats está com RLS ligado mas sem nenhuma política de
-- leitura, então o painel recebe sempre uma lista vazia. Os acessos e cliques
-- continuam sendo gravados normalmente (pela RPC track_view_or_click); só a
-- leitura estava bloqueada. Rode este arquivo no SQL Editor do Supabase.
-- Gravação continua bloqueada para anon/authenticated (só via RPC).
-- ============================================================================

grant select on public.store_daily_stats to anon, authenticated;

drop policy if exists "Leitura pública das métricas" on public.store_daily_stats;
create policy "Leitura pública das métricas" on public.store_daily_stats
  for select to anon, authenticated using (true);

-- Conferência: deve listar as lojas com dias de métricas registrados
select store_id, count(*) as dias, sum(views) as visitas
from public.store_daily_stats
group by store_id
order by visitas desc;
