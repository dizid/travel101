# HappyRoam database review (T-1173, 1 Jan 2027, read-only)

## Summary

- Visitors cannot reach any table directly. There is no anon key: the Neon Data API is off and no anonymous database role exists. Only the Netlify functions (and the build and local scripts) connect.
- **Biggest risk: backups.** A deleted or damaged database can be rewound 6 hours, no more. There are no snapshots and no scheduled export.
- Row security is off on all tables, and the functions connect as the database owner.
- Indexes are fine for today's size. There are some duplicates.

Nothing was changed in any database. Proposed SQL: `db/proposed/` (needs Marc).

## Which database

- Provider: Neon Postgres 17, project **Travel** (`hidden-darkness-69201067`), AWS eu-west-2, Free plan.
- One branch (`production`), database `neondb`, about 37 MB.
- Confirmed the same endpoint in the local `.env.local` and in the Netlify production `DATABASE_URL` (role `neondb_owner`). The GitHub Actions secret used by the build was not readable and is assumed to be the same.
- Sign-in: Neon Auth (schema `neon_auth` in the same database).
- **bouw (Supabase `uupvttzssafksywgfonk`) is a different system and was not touched or queried.**

## Findings

### High

**H1. Backup and export gap.**
- Point-in-time restore window: 6 hours (`history_retention_seconds` 21600, the Free plan maximum). A mistake noticed the next day cannot be undone.
- Snapshots: none. Schedule: none. The Free plan allows 1 manual snapshot and no schedules.
- No `pg_dump` job in GitHub Actions or the laptop's crontab, and `pg_dump` is not installed on the laptop.
- The repo cannot rebuild the schema: `db/migrations/` has no `CREATE TABLE` for `user_profiles` (Pro status, Stripe ids), `users`, `user_activities`, `affiliate_clicks` or `newsletter_subscribers` (the last is created by the function itself).
- Recommendation (no cost): take the one manual snapshot now and add a weekly `pg_dump` kept outside Neon. The dump contains emails and password hashes, so it needs a private, encrypted place. Longer restore (7 days) needs a paid plan: not decided here.

### Medium

**M1. Functions use the owner role.** `neondb_owner` has `BYPASSRLS`, can drop tables and is a member of `neon_auth`. One injection bug or leaked `DATABASE_URL` would expose everything, including sessions and password hashes. Queries seen use parameters. Fix: `023_app_role.sql` (has preconditions; `newsletter.mts` runs `CREATE TABLE` on every sign-up, which a limited role is refused, tested).

**M2. Deleting a profile leaves personal data.** `DELETE /api/user` removes `user_profiles`, and `ai_usage` by cascade. `itineraries`, `ai_conversations`, `user_alerts`, `saved_matches` (all `user_id`) have no foreign key and stay. The `neon_auth` account stays too. Fix for the app tables: `021_delete_user_data.sql`.

**M3. Old domain is still a trusted sign-in origin.** Neon Auth trusts `https://happyroam.travel`, which is not renewed and expires 15 Jan 2027. Whoever registers it next would be trusted by the sign-in service. Action: remove it in Neon Auth after the redirect is no longer needed, and before it can be re-registered. Also remove `main--travel303.netlify.app` if unused. This is a settings change, not SQL.

### Low

**L1. Row security disabled on all 26 public tables, 0 policies.** No exposure today (see summary). Fix as a second line of defence: `022_enable_rls.sql`.

**L2. Sign-in settings.** Email verification is off, password reset does not end other sessions, and localhost is allowed on production. Settings changes, not SQL.

**L3. Unused legacy tables** `users`, `user_activities`, `affiliate_clicks` (0 rows, from before Neon Auth). No query for them was found in `netlify/functions`. Not proposing a drop.

**L4. Migration folder.** Two files numbered 003 and three numbered 011, and no record of which have run.

## Tables

Anon reach is "no" for every table: Data API off, no anonymous role, no grants to `PUBLIC`. "API" means the data can come out through a function.

| Table | Rows | RLS | Policies | Anon key | Through the API |
|---|---|---|---|---|---|
| affiliate_clicks | 0 | off | 0 | no | not used |
| ai_anon_usage | 1 | off | 0 | no | internal |
| ai_cache | 84 | off | 0 | no | cached AI answers |
| ai_conversations | 0 | off | 0 | no | own rows (user_id) |
| ai_usage | 1 | off | 0 | no | own rows |
| attraction_recommendations | 308 | off | 0 | no | public content |
| attraction_secrets | 18 | off | 0 | no | content |
| attraction_tips | 33 | off | 0 | no | content |
| attractions | 1100 | off | 0 | no | public content |
| heritage_events | 321 | off | 0 | no | public content |
| heritage_images | 287 | off | 0 | no | public content |
| itineraries | 0 | off | 0 | no | own rows |
| itinerary_activities | 0 | off | 0 | no | own rows (ownership checked via trip) |
| itinerary_days | 0 | off | 0 | no | own rows (ownership checked via trip) |
| newsletter_subscribers | 1 | off | 0 | no | write only |
| onward_bookings | 0 | off | 0 | no | own rows |
| province_safety | 7 | off | 0 | no | public |
| saved_matches | 0 | off | 0 | no | own rows |
| scam_reports | 7 | off | 0 | no | public when verified; reporter id stripped |
| temple_info | 0 | off | 0 | no | public content |
| thai_festivals | 58 | off | 0 | no | public |
| travel_guides | 31 | off | 0 | no | public when published |
| user_activities | 0 | off | 0 | no | not used |
| user_alerts | 0 | off | 0 | no | own rows |
| user_profiles | 10 | off | 0 | no | own row |
| users | 0 | off | 0 | no | not used |

`neon_auth` (9 tables: account, invitation, jwks, member, organization, project_config, session, user, verification): RLS off, owned by the `neon_auth` role, no anon reach. Managed by Neon; leave as is.

No views, no `SECURITY DEFINER` functions. "Own rows" rests on the functions: the user id comes from a verified Neon Auth token and queries filter on it. This review checked the queries' filters, not every request path; `attraction_secrets` Pro gating was not tested.

## Indexes

- Foreign keys: every foreign key column has an index. Nothing missing there.
- `user_id` columns used for filtering are all indexed.
- Duplicates (11): listed with reasons in `020_index_cleanup.sql`.
- Missing: `usage_date` on `ai_usage` and `ai_anon_usage` for the daily site-wide AI cap. Added in 020.
- Not urgent: largest table is 1,100 rows. Several indexes show 0 scans (for example `idx_festivals_date_2025`, `idx_attractions_external_ids`); left alone, the statistics are too thin to judge.

## How the SQL was checked

020 to 023 ran on a local in-memory Postgres (PGlite) with stand-in tables: all apply; the delete trigger removes only the deleted user's rows; the app role can read and write rows, and is refused `CREATE TABLE IF NOT EXISTS` and `DROP TABLE`; another role reads 0 rows. Not run against Neon. Rollback statements were not run.
