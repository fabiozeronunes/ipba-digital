-- ==============================================================
-- MEMBROS: DATA DE NASCIMENTO, MEMBRO DESDE, MINISTÉRIO, CARGO
-- + tabelas auxiliares ministries e cargos (alimentam os selects
--   do formulário de cadastro de membros).
-- SQL Editor do Supabase. Idempotente. Usa helpers de
-- RODAR_NO_SUPABASE.sql (is_leader).
-- ==============================================================

-- 1) Novas colunas no cadastro de membros
alter table members add column if not exists birth_date date;
alter table members add column if not exists member_since date;
alter table members add column if not exists ministry text;
alter table members add column if not exists cargo text;

-- 2) Tabela de ministérios
create table if not exists ministries (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  created_at timestamp with time zone default timezone('utc', now())
);

alter table ministries enable row level security;

drop policy if exists "Everyone can view ministries" on ministries;
create policy "Everyone can view ministries" on ministries
  for select using (true);

drop policy if exists "Leaders can manage ministries" on ministries;
create policy "Leaders can manage ministries" on ministries
  for all using (public.is_leader()) with check (public.is_leader());

grant select, insert, update, delete on ministries to authenticated;

-- 3) Tabela de cargos
create table if not exists cargos (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  created_at timestamp with time zone default timezone('utc', now())
);

alter table cargos enable row level security;

drop policy if exists "Everyone can view cargos" on cargos;
create policy "Everyone can view cargos" on cargos
  for select using (true);

drop policy if exists "Leaders can manage cargos" on cargos;
create policy "Leaders can manage cargos" on cargos
  for all using (public.is_leader()) with check (public.is_leader());

grant select, insert, update, delete on cargos to authenticated;

-- 4) Seed opcional (não duplica o que já existe)
insert into ministries (name) values
  ('Louvor'), ('Ação Social'), ('Ensino'), ('Diaconato')
on conflict (name) do nothing;

insert into cargos (name) values
  ('Membro'), ('Líder de Célula'), ('Diácono'), ('Presbítero')
on conflict (name) do nothing;

-- FIM. Tela Membros ganha campos + painel "Ministérios e Cargos".
