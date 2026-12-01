# MindLog

MindLog is a mobile-first web app for tracking daily symptoms, notes, and medication intake. I moved storage from IndexedDB to Supabase so users can access their records across devices, and added PostgreSQL row-level security to isolate records by account.

[Live application](https://mindlog-orcin.vercel.app/) · [Database setup](supabase/README.md)

> The deployed application requires Google sign-in. Access may be restricted because it handles sensitive personal health records.

## Project overview

| | |
| --- | --- |
| Development period | October 2026 |
| Role | Solo developer responsible for product design, implementation, and deployment, with Codex assistance |
| Tech stack | React, TypeScript, Vite, Tailwind CSS, Supabase, PostgreSQL, Google OAuth, Vercel |
| Previous storage | IndexedDB (Dexie) |

## Features

- Create, read, update, and delete daily health records, including symptom severity and optional notes.
- Review symptom and medication history in a calendar; track medication intake and missed doses.
- View 7-day and 30-day statistics and a 1–4-week summary for preparing for medical appointments.
- Access account-owned records across devices through Supabase.
- Export and restore versioned JSON backups without overwriting existing entries.
- Add the app to a mobile home screen with its web app manifest.

## Architecture

```mermaid
flowchart LR
    A[React + TypeScript UI] --> B[MindLog data access layer]
    A --> C[Supabase Auth / Google OAuth]
    C --> B
    B --> D[Supabase Data API]
    D --> E[(PostgreSQL / RLS)]
    F[Vercel] -. hosts .-> A
```

The application originally stored records in IndexedDB. Its active data access layer now uses Supabase as the source of truth, enabling authenticated access from multiple devices. The original Dexie implementation remains in `src/db.ts` as legacy code; it is not the active storage path.

### Engineering decisions

| Problem | Approach and result |
| --- | --- |
| Records were limited to one browser/device. | Replaced the active local storage path with a cloud data access layer. Authenticated users can retrieve the same records on different devices. |
| Health data must stay isolated between accounts. | Enabled PostgreSQL Row Level Security on four tables, with authenticated-user ownership policies for each CRUD operation. |
| Multiple views and components could request the same data. | Implemented a 60-second in-memory cache, scoped by user ID, and deduplicated in-flight reads. Writes invalidate affected entries. |
| Stale data could reappear after logout, account changes, or writes. | Clear the cache when the signed-in user ID changes or the user signs out, and remount the app for each account. Cache counters prevent in-flight reads from repopulating entries cleared by account changes or invalidated by writes. |
| Restoring a backup must not destroy existing records. | Validate JSON version 2, duplicate keys, and medication references; insert missing entries only, preserving existing values. |

These decisions can be inspected in [mindlogApi.ts](src/lib/mindlogApi.ts), [AuthGate.tsx](src/components/AuthGate.tsx), [DataBackup.tsx](src/components/DataBackup.tsx), and [schema.sql](supabase/schema.sql).

## Data model

| Table | Purpose | Identity / constraint |
| --- | --- | --- |
| `symptom_records` | Daily symptoms, severity, and notes | `(user_id, date)` primary key: one record per user per day |
| `favorite_settings` | User-specific symptom preferences | `(user_id, symptom_id)` primary key |
| `medications` | Medication details and active status | UUID primary key and unique `(id, user_id)` |
| `medication_logs` | Daily taken/missed check-ins | `(user_id, medication_id, date)` primary key; composite foreign key to the same user's medication |

## Local development

Prerequisites: Node.js 22.13+ (22.x) or 24+, npm, and your own Supabase project.

```bash
git clone https://github.com/Tale1819/mindlog_public.git
cd mindlog_public
npm ci
cp .env.example .env.local
```

Follow [the Supabase setup guide](supabase/README.md) to create the schema, configure Google OAuth, and fill in the project URL and publishable key in `.env.local`.

```bash
npm run dev
```

Run the configured checks and production build:

```bash
npm run lint
npm run build
```

For deployment, set the same environment variables in Vercel and configure the deployed origin in Supabase's authentication redirect settings.

## Project structure

```text
src/
├── App.tsx                  # Main application and navigation
├── components/              # Auth, records, medication, analytics, backup
├── lib/
│   ├── supabase.ts          # Browser-side Supabase client
│   └── mindlogApi.ts        # Cloud CRUD, cache, export and restore
├── data/                    # Symptom catalogue and icons
├── utils/                   # Date helpers
└── db.ts                    # Legacy IndexedDB implementation
supabase/
├── schema.sql              # Database schema and RLS policies
└── README.md               # Setup and security notes
public/
└── manifest.webmanifest    # Mobile installation metadata
```

## Privacy and limitations

- Use only a publishable client key; never expose a Supabase secret/service-role key, OAuth client secret, or real health records in this repository.
- JSON backups contain unencrypted personal information and should be stored privately.
- Backup restore is additive, not atomic. A network failure may result in a partial restore; existing entries are not overwritten.
- The cloud-backed application requires a connection. The manifest supports home-screen installation, but full offline synchronization and automatic import of old IndexedDB data are not implemented.
- MindLog is a personal record-keeping tool, not a diagnostic or treatment service.
