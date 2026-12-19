-- ==============================================================
-- EBD ANEXO — SQL Editor do Supabase
-- Coluna de anexo (imagem/documento) na aula + permissão de
-- upload na pasta ebd/ do bucket imagens-evento.
-- Roda depois de CRIAR_EBD.sql.
-- ==============================================================

alter table ebd_lessons add column if not exists attachment_url text;
alter table ebd_lessons add column if not exists attachments jsonb default '[]';

-- Upload de anexos da EBD (pasta ebd/) além das pastas já existentes
drop policy if exists "Authenticated upload donations photos" on storage.objects;
create policy "Authenticated upload donations photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'imagens-evento'
  and (storage.foldername(name))[1] in ('doacoes', 'event-banners', 'home-banners', 'ebd')
);
