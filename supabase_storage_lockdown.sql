-- ============================================================================
-- LinksVi — Fecha a escrita anônima no bucket `logos`
-- ============================================================================
-- Rode no SQL Editor do Supabase SOMENTE DEPOIS de publicar na Vercel a versão
-- com /api/upload-url e de cadastrar a variável SUPABASE_SERVICE_ROLE_KEY.
-- Pode rodar mais de uma vez.
--
-- Depois disso, os uploads só funcionam com o token assinado que a função
-- /api/upload-url gera depois de validar a senha. A leitura pública dos
-- arquivos (URLs /object/public/logos/...) continua funcionando normalmente.
-- ============================================================================

-- 1) Mostra as políticas atuais do Storage (para conferência)
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects';

-- 2) Remove toda política de INSERT/UPDATE/DELETE/ALL que cite o bucket `logos`
--    ou que valha para qualquer bucket (sem filtro de bucket_id)
do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      and (
        coalesce(qual, '') || coalesce(with_check, '') ilike '%logos%'
        or coalesce(qual, '') || coalesce(with_check, '') not ilike '%bucket_id%'
      )
  loop
    execute format('drop policy if exists %I on storage.objects', p.policyname);
    raise notice 'Política removida: %', p.policyname;
  end loop;
end;
$$;

-- 3) Limites no próprio bucket: 25 MB (maior limite do painel, o do PDF)
--    e só imagens e PDF
update storage.buckets
set public = true,
    file_size_limit = 26214400,
    allowed_mime_types = array[
      'image/png', 'image/jpeg', 'image/webp', 'image/gif',
      'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon',
      'application/pdf'
    ]
where id = 'logos';

-- 4) Conferência final: não deve sobrar nenhuma política de escrita para `logos`
select policyname, cmd, roles
from pg_policies
where schemaname = 'storage' and tablename = 'objects';
