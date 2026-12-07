# Getting the Supabase schema

The site's database lives in the Supabase project `cdkcuiuodhhhmlidyamj`. The repository describes how the site *uses* it ([DATA-MODEL.md](DATA-MODEL.md)), but not how it is *set up*: the tables, the access rules (row-level security), the `is_admin()` function, the `uploads` bucket and the realtime setting. Those exist only in Supabase. This guide says how to copy them out, so they can be kept and checked.

Everything here only **reads**. Nothing changes the database.

## Which kind of admin are you?

"Admin" can mean two different things here:

| You can… | You are… | What you can do |
|---|---|---|
| Sign in on dragonkinsosrs.com with the lock button and edit the site | A **site admin**: a user in Supabase Authentication, listed in the `admins` table | Nothing below. A site admin can't see the schema |
| Open the project at [supabase.com/dashboard](https://supabase.com/dashboard) | A **project member** (Owner, Administrator, Developer or Read-only) | Follow method A |

If you're only a site admin, ask the owner to add you to the organisation: **Organization settings → Team → Invite**. The **Read-only** role is enough for method A. Alternatively, send the owner this guide and ask them to run method A and send you the results.

## Until then: what the site expects

The real setup hasn't been exported yet (December 2026). This section is **worked out from the code**: `src/data/supabaseStore.js` and `src/auth/`. It is what the database must allow for the site to work. It is not a copy of what is there, so don't run anything based on it. When the export arrives, compare it with this list, then replace this section with the real setup.

The React site makes the same requests the old site did, so the refactor went ahead without the export. Keep it that way: **don't add new tables, columns, functions or document paths until the real setup is known.**

| Object | What the site needs | Why we think so | Confirmed? |
|---|---|---|---|
| `docs.path` | Text, the primary key | Writes are upserts by `path`. Realtime delete events carry `old.path`, which Supabase only sends for key columns (unless replica identity is full) | ☐ |
| `docs.data` | `jsonb` | Holds every document as JSON | ☐ |
| `docs.updated_at` | `timestamptz` | Set on every write | ☐ |
| Reading `docs` | Anyone, signed in or not | The site loads for every visitor without signing in | ☐ |
| Writing `board/*` | Admins only (`is_admin()`), including deletes | Only admins edit boards. [DATA-MODEL.md](DATA-MODEL.md#who-can-write-what) | ☐ |
| Writing `marks/*`, `race/*`, `says/*`, `bil/*`, `teamicons/*` | Anyone, including deletes | Players stamp tiles, move, play and pick icons without signing in. Admin "reset" buttons delete or overwrite them | ☐ |
| Other paths in `docs` | Nobody, ideally | The site doesn't use any | ☐ |
| `admins` table | Columns `email`, `name`, `role`. A signed-in user can read at least their own row | The nav looks up `name, role` by the user's email | ☐ |
| `is_admin()` | A function with no arguments, returning `true` when the signed-in user's email is in `admins`. Probably `security definer` | Called as `rpc("is_admin")` | ☐ |
| Realtime | Table `docs` in the `supabase_realtime` publication | The site subscribes to all changes on `docs` | ☐ |
| `uploads` bucket | Public reading. Only admins can upload. No overwriting | Pictures are shown by public URL and uploaded with `upsert: false` | ☐ |
| Authentication | Email and password. Users are invited, not self-registered. Redirect URLs include `https://dragonkinsosrs.com/` | Invite and password-reset emails bring users back to the site | ☐ |

**Things to check most closely in the export:** whether anyone could write `board/*` or other paths without being an admin, and whether anyone could delete everything in the game collections. The browser stops this today, but only the access rules really do.

## Method A: SQL Editor (recommended, nothing to install)

1. Open the project in the dashboard, then **SQL Editor → New query**.
2. Paste the query below and click **Run**. It only reads Postgres's own catalogue tables.
3. In the results, use **Export → CSV** (or Copy) and save the file as `supabase/schema-report.csv`.

```sql
-- Dragonkins: read-only report of how the database is set up.
select 'table' as kind, c.table_name::text as name,
       string_agg(c.column_name || ' ' || c.data_type
         || case when c.is_nullable = 'NO' then ' not null' else '' end
         || coalesce(' default ' || c.column_default, ''), ', ' order by c.ordinal_position)::text as definition
  from information_schema.columns c
 where c.table_schema = 'public'
 group by c.table_name
union all
select 'constraint', conrelid::regclass::text, conname || ': ' || pg_get_constraintdef(oid)
  from pg_constraint where connamespace = 'public'::regnamespace
union all
select 'index', tablename::text, indexdef from pg_indexes where schemaname = 'public'
union all
select 'row level security', relname::text,
       case when relrowsecurity then 'enabled' else 'DISABLED' end
       || case when relforcerowsecurity then ', forced' else '' end
  from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
union all
select 'policy', schemaname || '.' || tablename,
       policyname || ': ' || cmd || ' to ' || array_to_string(roles, ', ')
       || coalesce(' using (' || qual || ')', '')
       || coalesce(' with check (' || with_check || ')', '')
  from pg_policies where schemaname in ('public', 'storage')
union all
select 'function', p.proname::text, pg_get_functiondef(p.oid)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
union all
select 'trigger', t.tgrelid::regclass::text, pg_get_triggerdef(t.oid)
  from pg_trigger t join pg_class r on r.oid = t.tgrelid
 where r.relnamespace = 'public'::regnamespace and not t.tgisinternal
union all
select 'grant', table_name::text, grantee || ': ' || string_agg(privilege_type, ', ')
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated')
 group by table_name, grantee
union all
select 'realtime', schemaname || '.' || tablename, pubname::text
  from pg_publication_tables where pubname = 'supabase_realtime'
union all
select 'bucket', name::text,
       'public=' || public::text
       || coalesce(', max size=' || file_size_limit::text, '')
       || coalesce(', types=' || array_to_string(allowed_mime_types, ','), '')
  from storage.buckets
order by 1, 2;
```

What each `kind` of row tells you:

| kind | Answers |
|---|---|
| `table`, `constraint`, `index` | The columns of `docs` and `admins`, and their keys |
| `row level security` | Whether access rules are switched on for each table. `DISABLED` on `docs` or `admins` would let anyone write |
| `policy` | The access rules themselves: who may read, add, change or delete what. This is what [DATA-MODEL.md](DATA-MODEL.md#who-can-write-what) can only guess at today. Rows starting `storage.` are the rules for picture uploads |
| `function` | `is_admin()` and any other database functions, in full |
| `trigger` | Anything that runs automatically on a change (for example setting `updated_at`) |
| `grant` | What visitors (`anon`) and signed-in users (`authenticated`) are allowed to try at all |
| `realtime` | Which tables push live updates |
| `bucket` | The `uploads` bucket: public or not, size and file type limits |

### Settings that aren't in the database

Note these by hand (screenshots are fine), from the dashboard:

- **Authentication → Sign In / Providers:** which sign-in methods are on, and whether new users can sign up by themselves (they shouldn't: admins are invited).
- **Authentication → URL Configuration:** the Site URL and redirect URLs. Invite and password-reset links only work for addresses listed there. The React app will need `https://dragonkinsosrs.com/` there, and `http://localhost:5173/` for local testing.
- **Authentication → Emails:** the invite and password-reset email templates, if they were changed.

## Method B: Supabase CLI (a proper SQL file)

This gives a `.sql` file that could rebuild the setup. It needs [Docker Desktop](https://www.docker.com/products/docker-desktop/) running, and the database password.

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref cdkcuiuodhhhmlidyamj
```

```powershell
npx supabase db dump --linked --schema public,storage -f supabase/schema.sql
```

- `link` asks for the **database password**. If you don't know it, ask the owner. **Don't reset it** (Project Settings → Database): anything else using the old password would stop working.
- `db dump` without `--data-only` copies the **structure only**, not the data. Never commit a data dump: the `admins` table holds staff email addresses.

## Where to keep the results

- Put them in a `supabase/` folder in the repository, and note the date you exported them.
- **The whole repository is published on the website** (see [OPERATIONS.md](OPERATIONS.md#deploying)). Before committing `supabase/`, add it to the `--exclude` list of the `rsync` line in `.github/workflows/pages.yml`, so it isn't served. Policies aren't secret, but there's no reason to publish them.
- Check that nothing you commit contains a password, a `service_role` key or a data dump.
- Then update [DATA-MODEL.md](DATA-MODEL.md): replace the "Not in this repository" note and the "Who can write what" table with what the policies actually say, and close known issue 1 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md).
