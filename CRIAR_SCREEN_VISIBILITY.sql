-- ==============================================================
-- TELAS VISÍVEIS NO MENU — SQL Editor do Supabase
-- Admin escolhe no Painel de Controle quais telas membros veem.
-- Idempotente. Usa helpers do RODAR_NO_SUPABASE.sql.
-- ==============================================================

create table if not exists screen_visibility (
  screen_key text primary key,
  visible boolean not null default true,
  updated_at timestamp with time zone default timezone('utc', now())
);

alter table screen_visibility enable row level security;

-- Leitura: todos logados (menu inferior precisa)
drop policy if exists "Everyone can view screen visibility" on screen_visibility;
create policy "Everyone can view screen visibility" on screen_visibility
  for select using (true);

-- Gerenciamento: apenas líderes
drop policy if exists "Leaders can manage screen visibility" on screen_visibility;
create policy "Leaders can manage screen visibility" on screen_visibility
  for all using (public.is_leader()) with check (public.is_leader());

grant select, insert, update, delete on screen_visibility to authenticated;

-- Seed: todas visíveis por padrão (home fica sempre fora do menu)
insert into screen_visibility (screen_key, visible) values
  ('donations', true),
  ('announcements', true),
  ('services', true),
  ('cells', true),
  ('events', true),
  ('studies', true),
  ('contributions', true),
  ('admin', true)
on conflict (screen_key) do nothing;

-- FIM. Painel de Controle ganha seção "Telas visíveis para membros".
