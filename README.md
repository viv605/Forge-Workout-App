# FORGE — iPhone PWA starter

This is the first working foundation of FORGE: an offline-first workout tracker designed for iPhone Safari.

## Included in this first build
- Five-tab navigation
- Dark neon-green design
- Local browser storage
- Exercise library with search and instructions
- Routine creation and editing
- Workout session logging (sets, weight, reps, completion)
- Previous performance display
- Rest timer
- Weekly planner
- Basic workout history and stats
- Initial achievement rules
- JSON backup and restore
- PWA manifest and service worker

## Install on iPhone
A PWA must be served from a secure HTTPS website to be installable and to use its service worker. You can host these files using a free static hosting service, then open the HTTPS address in Safari and choose Share → Add to Home Screen.

## Important limitations in this starter
- Local data is stored in the browser's localStorage. Export backups regularly.
- The first release is a functional foundation, not yet a fully hardened production app.
- Background rest timer alerts are limited by iOS browser behaviour; the visible timer recalculates accurately when reopened, but reliable background alarms require additional platform-specific work.
- The analytics and intelligence features are basic in this initial build and can be expanded.
- Keep a backup before clearing browser data or removing the app.

## Development
Edit `index.html`, `styles.css` and `app.js`. No build step or package manager is required.


## Cloud accounts and sync (Build 30.1)

FORGE now includes an optional email/password account panel in Profile. The app uses Supabase Auth and the public publishable key; passwords are handled by Supabase Auth and are never stored in FORGE's workout database.

### Supabase configuration

Before enabling the account flow for users, configure the FORGE Supabase project's Authentication URL settings:

- Set the Site URL to the deployed FORGE URL: `https://viv605.github.io/forge-workout-app/`.
- Add that exact URL to the allowed Redirect URLs.
- Keep email/password authentication enabled and email confirmation enabled.
- Configure the email confirmation template to use the Supabase confirmation URL as documented by Supabase.

The browser app contains only the project URL and publishable key. The publishable key is intended for browser use; the database's row-level security policies are mandatory. Never place a service-role key in this repository or browser code.

### Sync and recovery

Home and the workout summary show whether a change is saved only on this device, waiting for upload, synced, or paused. Tap the Home status to open Profile. The sync timestamp is the last confirmed cloud write. Keep using the same browser or installed app until your latest workout is confirmed.

- On first sign-in, FORGE asks before uploading existing data. An empty device can load its account's cloud copy. When both copies are empty the first new workout syncs automatically.
- If sync pauses, first use **Profile → Export backup** on the device containing the new workout. Keep the file private. Check the signed-in account and use **Recheck both copies**. Merge keeps distinct workout IDs. Choose the preferred version for matching records, settings and conflicting active workouts. A completed workout takes priority over a stale active copy.
- **Replace** discards one entire copy, including workouts and routines. Use it only after checking both copies, for example to confirm an intentional deletion. When both copies exist, FORGE saves the latest pre-decision pair on this device. Export earlier recovery files before another decision. If storage is full, the operation stops.
- To recover, export the relevant pre-sync copy from the account panel, then use **Profile → Import backup**. Export your current data first. Restored edits can sync to the account. Account-specific recovery files stay in browser storage and reappear in the UI when that account reconnects. Clearing site data can remove them.
- Reset requires a confirmed signed-out, unlinked device. Sign-out checks for unsynced changes and clears the working copy. It does not erase cloud history. Avoid sharing a browser profile for sensitive workouts.

### Implementation and verification

Sync checks the server's updated_at revision before writing and checks local data again after network waits. Offline edits retry on reconnect, visibility changes and a foreground timer. A cold start with an unknown baseline and different data requires review. The service worker only serves preinstalled app assets. The database schema and cloud permissions are unchanged.

Run `node --test tests/sync.test.mjs` with Node 24. The 24-test suite uses simulated storage, Supabase calls, timers and UI elements. It does not connect to production. GitHub Actions runs this suite on pull requests, checks JavaScript syntax, and checks patch whitespace.

Before release, test on a disposable account in Safari and the installed iPhone app. Start offline, log a set, reconnect, and verify the completed session from another device. Create conflicting edits on two devices and confirm that both backup files import correctly. Check account switching, email confirmation, password recovery, and upgrade from an existing cached installation. Verify that a separate account cannot read the first account's records.

### ChatGPT read-only connection (OAuth / MCP foundation)

The repository also contains a consent page at `/oauth/consent.html` and an authenticated MCP Edge Function at `supabase/functions/forge-mcp/index.ts`.

The MCP server exposes read-only tools for workout summaries, workout history, saved routines, and training schedules. It uses Supabase's OAuth protected-resource middleware and a user-scoped Supabase client, so each request is limited by the signed-in user's RLS policies. It does not expose write tools or the service-role key.

The database policies intentionally allow direct FORGE user sessions to insert/update their own snapshot, while OAuth client tokens (identified by the JWT `client_id` claim) can only read their own row. This makes ChatGPT-style OAuth access read-only at the database layer as well as at the MCP tool layer.

Before this can be connected:
1. In Supabase Authentication > URL Configuration, set the Site URL to `https://viv605.github.io/forge-workout-app/` and allow the consent redirect `https://viv605.github.io/forge-workout-app/oauth/consent.html`.
2. In Authentication > OAuth Server, enable OAuth 2.1 and dynamic client registration, and set the authorization path to `/oauth/consent.html`.
3. Confirm the project's JWT signing key uses ES256 or RS256, as required by the Supabase MCP authentication middleware.
4. Deploy the `forge-mcp` Edge Function with gateway JWT verification disabled so the OAuth discovery challenge can be returned; the function's Supabase middleware validates user tokens itself.
5. Connect the deployed function URL to ChatGPT as a custom MCP server and complete the OAuth consent flow.

OAuth 2.1 server is currently a Supabase beta feature. No ChatGPT connection is active until the dashboard configuration, function deployment, and user-authorised connection are completed.
