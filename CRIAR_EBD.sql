-- ==============================================================
-- EBD — Escola Bíblica Dominical — SQL Editor do Supabase
-- Cadastra aulas da semana (tema, tópico, texto, observações),
-- número total do curso e marca aulas realizadas por semana.
-- Idempotente. Usa helpers do RODAR_NO_SUPABASE.sql (is_leader).
-- ==============================================================

create extension if not exists "pgcrypto";

-- Curso (linha única: total de aulas)
create table if not exists ebd_course (
  id int primary key default 1,
  total_lessons int not null default 0,
  updated_at timestamp with time zone default timezone('utc', now())
);

-- Aulas
create table if not exists ebd_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_number int not null,
  title text,
  topic text,
  text_ref text,
  notes text,
  lesson_date date,
  attachment_url text,
  done boolean not null default false,
  done_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc', now()),
  unique (lesson_number)
);

alter table ebd_course enable row level security;
alter table ebd_lessons enable row level security;

-- Leitura: todos logados (menu + Home)
drop policy if exists "Everyone can view ebd lessons" on ebd_lessons;
create policy "Everyone can view ebd lessons" on ebd_lessons
  for select using (true);

drop policy if exists "Everyone can view ebd course" on ebd_course;
create policy "Everyone can view ebd course" on ebd_course
  for select using (true);

-- Gerenciamento: apenas líderes
drop policy if exists "Leaders can manage ebd lessons" on ebd_lessons;
create policy "Leaders can manage ebd lessons" on ebd_lessons
  for all to authenticated
  using (public.is_leader())
  with check (public.is_leader());

drop policy if exists "Leaders can manage ebd course" on ebd_course;
create policy "Leaders can manage ebd course" on ebd_course
  for all to authenticated
  using (public.is_leader())
  with check (public.is_leader());

grant select on ebd_lessons to authenticated;
grant insert, update, delete on ebd_lessons to authenticated;
grant select on ebd_course to authenticated;
grant update on ebd_course to authenticated;

-- Linha única do curso
insert into ebd_course (id, total_lessons)
values (1, 0)
on conflict (id) do nothing;
