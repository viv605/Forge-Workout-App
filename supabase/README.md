# FORGE cloud foundation

This directory contains the first secure backend foundation for optional FORGE accounts and cloud workout sync.

## Architecture

- Supabase Auth manages email/password credentials. FORGE never stores or logs passwords.
- `public.forge_user_data` stores one JSON snapshot per authenticated user.
- Row Level Security (RLS) restricts reads and writes to `auth.uid() = user_id`.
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

Cloud storage does not automatically grant ChatGPT access. A separate authenticated, read-only API / connector must be designed and authorised. It must identify the signed-in user, return only that user's permitted training data, and never use a service-role key in the client. Do not create a public unauthenticated workout endpoint.

## Current status

This is the database foundation only. It does not yet add account UI, browser authentication, automatic sync, or a ChatGPT connector. Those depend on a real Supabase project and careful client-side migration/conflict handling.
