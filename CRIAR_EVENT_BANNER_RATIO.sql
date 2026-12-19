-- ==============================================================
-- EVENTOS: FORMATO DO BANNER (16:9 paisagem / 9:16 retrato)
-- SQL Editor do Supabase. Idempotente.
-- ==============================================================

alter table events add column if not exists banner_ratio text default '16:9';

-- FIM. Form de evento ganha seletor "Formato" ao lado de
-- "Escolher arquivo"; cards da tela Eventos e da Home passam
-- a respeitar o formato escolhido.
