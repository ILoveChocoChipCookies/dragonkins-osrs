-- Step 3 of the Billionaire update: stop visitors writing bil/p{N} directly. After this, only the
-- bil_* functions (supabase/billionaire.sql) can change a run, and admins can still reset runs.
--
-- Run it only after the site update that uses the bil_* functions is live, or players on the old
-- site can't save their runs. To undo it, run it again with "bil" added back to the three lists.

drop policy if exists "players add game data" on public.docs;
drop policy if exists "players change game data" on public.docs;
drop policy if exists "players remove game data" on public.docs;

create policy "players add game data" on public.docs for insert to anon, authenticated
  with check (path ~ '^(marks|race|says|teamicons)/[A-Za-z0-9_-]{1,20}$'
              and pg_column_size(data) < 100000);
create policy "players change game data" on public.docs for update to anon, authenticated
  using (path ~ '^(marks|race|says|teamicons)/[A-Za-z0-9_-]{1,20}$')
  with check (path ~ '^(marks|race|says|teamicons)/[A-Za-z0-9_-]{1,20}$'
              and pg_column_size(data) < 100000);
create policy "players remove game data" on public.docs for delete to anon, authenticated
  using (path ~ '^(marks|race|says|teamicons)/[A-Za-z0-9_-]{1,20}$');
