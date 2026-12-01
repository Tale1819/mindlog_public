# Supabase setup

MindLog uses Supabase Auth (Google OAuth) and PostgreSQL as the active cloud storage for symptoms, notes, preferences, medication details and check-ins.

## Set up your own project

1. Create a Supabase project.
2. Open the SQL Editor and run [schema.sql](./schema.sql) to create the four application tables, constraints, grants, and Row Level Security policies.
3. Configure the Google provider in Supabase Authentication. Use your own Google OAuth credentials, register the callback URL supplied by Supabase in Google Cloud, and store the client secret only in the provider configuration.
4. Set the site URL and allowed redirect origins for your app (for example, `http://localhost:5173` for development and your deployed origin for production). The application passes its current origin as the OAuth redirect destination.
5. Copy the project URL and **publishable key** into the frontend's `.env.local` using the root [environment variables template](../.env.example). Do not use a secret key or `service_role` key in Vite.
6. Run the application and sign in with a test account.

## Access control

- All four application tables have RLS enabled. Anonymous access is revoked by the schema; authenticated access is restricted by per-user ownership policies.
- Each CRUD policy uses `auth.uid()`; update policies check both the existing and new row.
- The composite foreign key on medication logs prevents a log from referencing a medication owned by a different user.
- Client-side account filtering and in-memory cache scoping complement RLS; they are not substitutes for database authorization.
- Optionally, for a personal deployment that should accept only one approved account, use [owner_only.sql](./owner_only.sql) after the main schema. Replace the placeholder with the intended user UID in your own SQL Editor; do not commit that UID.

## Verification checklist

Use separate test accounts and synthetic data in a non-production project.

- Confirm that signed-out requests cannot access application tables.
- Create records as account A; confirm account B cannot read, modify, or delete them.
- Confirm account A cannot create records or medication logs on behalf of account B.
- Sign out or change accounts and check that records from the previous account are no longer displayed.
- Modify a record and confirm subsequent reads reflect the update.
- Confirm JSON export and additive restore preserve existing rows, and that invalid or duplicate entries are rejected.
- Check analytics and calendar results after creating records on another device.

## Backup and legacy storage

The current application exports version 2 JSON from Supabase. Restore inserts only missing entries, does not overwrite existing rows, and may be partially completed if a request fails. Backups are **not encrypted**. Never commit them or real health records.

The legacy IndexedDB implementation is retained in `src/db.ts`. Existing IndexedDB records are not automatically migrated by running the schema. Version 1 local backups are not supported by the current version 2 restore flow.

Do not import real health information into a new project until authentication, RLS isolation, and backup behavior have been verified.
