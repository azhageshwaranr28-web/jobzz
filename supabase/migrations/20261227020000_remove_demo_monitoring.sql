-- Remove only obsolete demo connection and monitoring records.
-- Preserve profiles, applications, saved jobs, leads, and non-demo preferences.
delete from public.connections where status = 'demo' or mode = 'demo';
delete from public.saved_searches where status = 'demo';

-- New records use real workspace states; legacy values remain readable for
-- existing installations but are no longer created by the current app.
alter table public.connections alter column status set default 'setup_required';
alter table public.connections alter column mode set default 'manual';
alter table public.saved_searches alter column source set default 'public';
alter table public.saved_searches alter column status set default 'active';
