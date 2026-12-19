-- ==============================================================
-- EBD PRESENÇA — SQL Editor do Supabase
-- Marcar presença dos membros na aula (clicando no nome).
-- Roda junto com CRIAR_EBD.sql (precisa existir ebd_lessons).
-- ==============================================================

create table if not exists ebd_attendance (
  lesson_id uuid not null references ebd_lessons(id) on delete cascade,
  member_id uuid not null,
  present boolean not null default true,
  marked_at timestamp with time zone default timezone('utc', now()),
  primary key (lesson_id, member_id)
);

alter table ebd_attendance enable row level security;

-- Leitura: todos logados
drop policy if exists "Everyone can view ebd attendance" on ebd_attendance;
create policy "Everyone can view ebd attendance" on ebd_attendance
  for select using (true);

-- Gerenciamento: apenas líderes
drop policy if exists "Leaders can manage ebd attendance" on ebd_attendance;
create policy "Leaders can manage ebd attendance" on ebd_attendance
  for all to authenticated
  using (public.is_leader())
  with check (public.is_leader());

grant select, insert, update, delete on ebd_attendance to authenticated;
