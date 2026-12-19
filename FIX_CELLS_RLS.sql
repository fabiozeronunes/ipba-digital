-- ==============================================================
-- CÉLULAS VISÍVEIS PRA TODOS — SQL Editor do Supabase
-- Membro via "nenhuma célula cadastrada" enquanto admin via.
-- Remove TODA política de SELECT em cells (qualquer nome/role)
-- e recria uma permissiva. Insert/update/delete de líder intacto.
-- Idempotente.
-- ==============================================================

-- 1) Remove todas as policies de select em cells
do $$
declare pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public'
      and tablename = 'cells'
      and cmd = 'select'
  loop
    execute format('drop policy %I on cells', pol.policyname);
  end loop;
end $$;

-- 2) Select aberto pra qualquer logado/anon
create policy "Everyone can view cells" on cells
  for select using (true);

-- 3) Coluna status usada pelo formulário e badge (não existia no banco)
alter table cells add column if not exists status text default 'ativo';

-- 4) Diagnóstico: se ainda falhar, cole a saída dessa query aqui
select policyname, roles, cmd from pg_policies where tablename = 'cells';
