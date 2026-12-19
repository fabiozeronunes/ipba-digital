-- ==============================================================
-- BADGES DA HOME — SQL Editor do Supabase
-- Admin escolhe no Painel de Controle quais caixas aparecem na
-- Home (eventos, informativos, doações, versículo, vídeos).
-- Idempotente. Usa helpers do RODAR_NO_SUPABASE.sql (is_leader).
-- ==============================================================

create table if not exists home_widgets (
  widget_key text primary key,
  visible boolean not null default true,
  updated_at timestamp with time zone default timezone('utc', now())
);

alter table home_widgets enable row level security;

-- Leitura: todos logados (Home precisa)
drop policy if exists "Everyone can view home widgets" on home_widgets;
create policy "Everyone can view home widgets" on home_widgets
  for select using (true);

-- Gerenciamento: apenas líderes
drop policy if exists "Leaders can manage home widgets" on home_widgets;
create policy "Leaders can manage home widgets" on home_widgets
  for all using (public.is_leader()) with check (public.is_leader());

grant select, insert, update, delete on home_widgets to authenticated;

-- Seed: tudo ligado por padrão
insert into home_widgets (widget_key, visible) values
  ('videos', true),
  ('versiculos', true),
  ('eventos', true),
  ('informativos', true),
  ('doacoes', true)
on conflict (widget_key) do nothing;

-- FIM. Painel de Controle ganha seção "Badges da Home".
