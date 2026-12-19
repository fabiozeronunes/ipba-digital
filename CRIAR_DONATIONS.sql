-- ==============================================================
-- TELA DOAÇÕES — rodar UMA vez no SQL Editor do Supabase
-- Cria tabela donations + políticas RLS.
-- Usa os helpers app_email()/is_leader() do RODAR_NO_SUPABASE.sql
-- (rodar esse antes, se ainda não rodou). Idempotente.
-- ==============================================================

create table if not exists donations (
  id uuid primary key default gen_random_uuid(),
  product_name text not null,
  category text,
  validity_date date,
  donor_phone text not null,
  donor_name text,
  donor_id uuid, -- sem FK: doação vale pra qualquer logado, sem exigir linha em members
  photo_url text,
  status text not null default 'confirmado',
  created_at timestamp with time zone default timezone('utc', now())
);

alter table donations enable row level security;

-- Lista visível pra todos logados
drop policy if exists "Everyone can view donations" on donations;
create policy "Everyone can view donations" on donations
  for select using (true);

-- Inserção: próprio doador ou líder
drop policy if exists "Members can insert own donation" on donations;
create policy "Members can insert own donation" on donations
  for insert with check (donor_id = auth.uid() or public.is_leader());

-- Confirmação/exclusão: apenas líderes
drop policy if exists "Leaders can update donations" on donations;
create policy "Leaders can update donations" on donations
  for update using (public.is_leader()) with check (public.is_leader());

drop policy if exists "Leaders can delete donations" on donations;
create policy "Leaders can delete donations" on donations
  for delete using (public.is_leader());

grant select, insert on donations to authenticated;

-- FIM. Voltar ao app: tela Doações deve carregar lista vazia sem erro.
