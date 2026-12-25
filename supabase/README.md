# FORGE cloud foundation

This directory contains the first secure backend foundation for optional FORGE accounts and cloud workout sync.

## Architecture

- Supabase Auth manages email/password credentials. FORGE never stores or logs passwords.
- `public.forge_user_data` stores one JSON snapshot per authenticated user.
- Row Level Security (RLS) restricts reads to the signed-in user's own row. Direct FORGE user sessions may insert/update their own snapshot; OAuth client tokens carrying a `client_id` claim are read-only.
- The browser may use only the Supabase project URL and publishable/anon key. Never put a service-role key in client code, GitHub, or ChatGPT.
- Existing localStorage remains the source of truth until cloud migration and conflict handling have been explicitly tested.

## Setup

1. Create a Supabase project owned by you.
2. In Supabase SQL Editor, run `schema.sql`.
3. In Project Settings → API, copy the Project URL and publishable key (or legacy anon key).
4. Keep those values private until they are entered directly into the FORGE configuration workflow. They are designed for browser use when RLS is correctly configured, but should still not be posted publicly.
5. Configure Auth → URL Configuration with the live FORGE origin and local development origin you use.
6. Enable email/password sign-in. For a public multi-user launch, keep email confirmation enabled and configure the email provider / rate limits.

## Before enabling app sync

The app integration must be reviewed and tested for:
- Sign-up, sign-in, sign-out, password reset and expired sessions.
- RLS isolation with two separate test accounts (including attempted cross-user reads and writes).
- First-login migration that never overwrites local data silently.
- Offline operation and retry behaviour.
- Two-device conflict handling. A last-write-wins whole-database snapshot is not safe enough to enable without explicit conflict detection.
- Account deletion and user-requested data deletion.
- No credentials or workout data in logs, URLs, analytics, or public GitHub files.

## ChatGPT access is a separate integration

Cloud storage does not automatically grant ChatGPT access. A separate authenticated, read-only MCP connector is being built in the app integration PR. Supabase OAuth 2.1 issues user-scoped tokens; the MCP server must use the caller-scoped Supabase client and RLS. The schema prevents OAuth tokens from inserting or updating workout snapshots, even if a future tool is accidentally given a write operation. Never use a service-role key in the connector or expose an unauthenticated workout endpoint.

## Current status

This is the database foundation only. It does not yet add account UI, browser authentication, automatic sync, or a ChatGPT connector. Those depend on a real Supabase project and careful client-side migration/conflict handling.
