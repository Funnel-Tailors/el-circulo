-- ============================================
-- FUERA NEWGAME+ DEL PORTAL
-- NEWGAME+ tiene su propio panel de admin y su tracking va a Turso
-- (repo newgameplus, commit 8cecc0b). Se deshace 20261020120000_newgameplus_portal.
--
-- Borrar el onboarding arrastra en cascada proyecto, hitos, tareas, reuniones,
-- conexiones, cachés y snapshots.
-- Los eventos históricos de client_funnel_events (project_slug 'newgameplus') se
-- conservan; el tracking_project solo se desactiva (la FK de eventos lo exige).
-- ============================================

DELETE FROM public.consulting_onboardings
WHERE id = '00000000-0000-4000-8000-0000006e6701';

UPDATE public.tracking_projects
SET active = false
WHERE slug = 'newgameplus';
