-- ==============================================================
-- CATEGORIAS DE DOAÇÃO — rodar UMA vez no SQL Editor do Supabase
-- Cria tabela donation_categories + RLS + categorias padrão.
-- Usa helpers app_email()/is_leader() do RODAR_NO_SUPABASE.sql.
-- Idempotente: pode rodar de novo.
-- ==============================================================

create table if not exists donation_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamp with time zone default timezone('utc', now())
);

alter table donation_categories enable row level security;

-- Leitura: todos logados (preenche o <select> da tela)
drop policy if exists "Everyone can view donation categories" on donation_categories;
create policy "Everyone can view donation categories" on donation_categories
  for select using (true);

-- Gerenciamento: apenas líderes (admin/pastor/presbitero/diakono)
drop policy if exists "Leaders can manage donation categories" on donation_categories;
create policy "Leaders can manage donation categories" on donation_categories
  for all using (public.is_leader()) with check (public.is_leader());

grant select, insert, update, delete on donation_categories to authenticated;

-- Categorias padrão (idempotente via on conflict)
insert into donation_categories (name) values
  ('alimento'),
  ('vestuário'),
  ('financeiro'),
  ('outro')
on conflict (name) do nothing;

-- FIM. Tela Doações: select carrega do banco, líderes veem painel de gestão.
