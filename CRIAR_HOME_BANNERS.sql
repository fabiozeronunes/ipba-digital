-- ==============================================================
-- BANNERS DA HOME — rodar no SQL Editor do Supabase
-- Imagem de chamada no topo de cada caixa da Home
-- (Vídeos, Versículo, Eventos, Informativos, Doações).
-- Idempotente.
-- ==============================================================

create table if not exists home_banners (
  section_key text primary key,   -- videos | versiculos | eventos | informativos | doacoes
  image_url text,
  link_url text,                  -- link ao tocar no banner (opcional)
  active boolean not null default true,
  updated_at timestamp with time zone default timezone('utc', now())
);

alter table home_banners enable row level security;

-- Visível pra todos logados
drop policy if exists "Everyone can view home banners" on home_banners;
create policy "Everyone can view home banners" on home_banners
  for select using (true);

-- Só líderes criam/editam/removem
drop policy if exists "Leaders can manage home banners" on home_banners;
create policy "Leaders can manage home banners" on home_banners
  for all to authenticated
  using (public.is_leader())
  with check (public.is_leader());

grant select on home_banners to authenticated;
grant insert, update, delete on home_banners to authenticated;

-- Storage: permite upload na pasta home-banners do bucket imagens-evento
drop policy if exists "Authenticated upload donations photos" on storage.objects;
create policy "Authenticated upload donations photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'imagens-evento'
  and (storage.foldername(name))[1] in ('doacoes', 'event-banners', 'home-banners')
);

-- FIM. Painel Admin ganha a seção "Banners da Home";
-- a Home passa a exibir o banner no topo da seção correspondente.
