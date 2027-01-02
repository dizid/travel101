# Proposed database changes (needs Marc)

Nothing here has been applied. These files are deliberately outside `db/migrations/`.
Report: `docs/database-review-2027-01.md`. Apply one at a time, on a Neon branch first.

| File | What it does | Order / condition |
|---|---|---|
| 020_index_cleanup.sql | Drops duplicate indexes, adds one for the daily AI limit | Any time |
| 021_delete_user_data.sql | Deleting a profile also removes that user's trips, chats, alerts and matches | Any time; check the product wish first |
| 022_enable_rls.sql | Row security on all app tables (deny by default) | Any time; the app's owner role is not affected |
| 023_app_role.sql | A limited database role for the live functions | After 022, and after the code and env changes listed in the file |

Each file has its rollback at the bottom.
