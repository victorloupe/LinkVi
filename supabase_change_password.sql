-- ============================================================================
-- LinksVi — A própria loja (ou o admin) troca a sua senha
-- ============================================================================
-- Rode este script no SQL Editor do Supabase do LinksVi. Pode rodar mais de uma vez.
--
-- A função confere a senha atual antes de gravar a nova (bcrypt), então só
-- quem sabe a senha de uma loja consegue trocá-la. Senha nova: 6 a 200 caracteres.
-- ============================================================================

set search_path = public, extensions;

create or replace function public.change_own_password(
  p_store_id text,
  p_current_password text,
  p_new_password text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_store_id is null or p_new_password is null
     or length(p_new_password) < 6 or length(p_new_password) > 200 then
    return false;
  end if;

  if not public.verify_store_password(p_store_id, p_current_password) then
    return false;
  end if;

  update public.stores
  set password = crypt(p_new_password, gen_salt('bf', 10))
  where id = p_store_id;

  return found;
end;
$$;

revoke all on function public.change_own_password(text, text, text) from public;
grant execute on function public.change_own_password(text, text, text) to anon, authenticated;
