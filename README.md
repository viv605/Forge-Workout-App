# FORGE

FORGE is an offline-first workout tracker for iPhone Safari. The static app supports quick workouts, routines, coach programmes, round view, progress tracking and optional cloud sync. It has no build step.

## Build 30.2 · Workout saving and recovery

- One finish action saves the effort rating, warm-up, cool-down, notes and sets. The rating stays blank if you do not select one.
- If an unchecked set has a value, including a prefilled target, **Review sets** takes you to the first one. **Finish anyway** keeps your entries. Only checked sets count towards progress.
- The completion screen uses the same record comparisons as Progress. Warm-ups are excluded, and time, reps and per-side efforts are compared separately.
- If the device cannot save, leave FORGE open. You can close the workout panel, open **Profile → Export backup** and save a file before freeing space. Check the download completed. Return to the active workout and retry. An export request does not confirm a cloud sync.
- **Review sync** previews up to three different workouts on each side, even if the overall counts match. Review the differences before choosing a merge or replacement.

## Local development

Run `node --test tests/*.test.mjs` from the repository root using Node 22.12 or newer. The automated checks use synthetic workouts and simulated browser storage and Supabase calls. They do not need a login or network access.

The keyboard tests use a simulated DOM. In a real browser, use Tab and Shift+Tab on the workout summary and save error, then check Escape and focus return. With VoiceOver, verify the exercise and set number after **Review sets**, the save error, the summary and the sync status. In a disposable sync conflict, check both replacement destinations and cancel each prompt. Confirm a refresh keeps focus in review without interrupting a workout.

For an isolated manual check, use a new browser profile on localhost and stay signed out. Serve the repository with `python3 -m http.server 8000 --bind 127.0.0.1`. Open `http://127.0.0.1:8000/`. Avoid production credentials when testing. On iPhone, installation requires an HTTPS origin. Rest timer notifications in the background depend on iOS.

## Cloud accounts and sync

FORGE includes an optional email/password account panel in Profile. The app uses Supabase Auth and the public publishable key; passwords are handled by Supabase Auth and are never stored in FORGE's workout database.

### Supabase configuration

Before enabling the account flow for users, configure the FORGE Supabase project's Authentication URL settings:

- Set the Site URL to the deployed FORGE URL: `https://viv605.github.io/forge-workout-app/`.
- Add that exact URL to the allowed Redirect URLs.
- Keep email/password authentication enabled and email confirmation enabled.
- Configure the email confirmation template to use the Supabase confirmation URL as documented by Supabase.

The browser app contains only the project URL and publishable key. The publishable key is intended for browser use; the database's row-level security policies are mandatory. Never place a service-role key in this repository or browser code.

### Sync and recovery

Home and the workout summary show whether a change is saved only on this device, waiting for upload, synced, or paused. Tap the Home status to open Profile. After an upload, FORGE reads the cloud copy back and compares it with the intended snapshot before reporting success. The sync status shows the completed workout count, latest workout date when available, and last confirmed cloud write time. Keep using the same browser or installed app until your latest workout is confirmed.

- On first sign-in, FORGE asks before uploading existing data. An empty device can load its account's cloud copy. When both copies are empty the first new workout syncs automatically.
- If sync pauses, first use **Profile → Export backup** on the device containing the new workout. Keep the file private. Check the signed-in account and use **Recheck both copies**. Merge keeps distinct workout IDs. Choose the preferred version for matching records, settings and conflicting active workouts. A completed workout takes priority over a stale active copy.
- **Replace** discards one entire copy, including workouts and routines. Use it only after checking both copies, for example to confirm an intentional deletion. When both copies exist, FORGE saves the latest pre-decision pair on this device. Export earlier recovery files before another decision. If storage is full, the operation stops.
- To recover, export the relevant pre-sync copy from the account panel, then use **Profile → Import backup**. Export your current data first. Restored edits can sync to the account. Account-specific recovery files stay in browser storage and reappear in the UI when that account reconnects. Clearing site data can remove them.
- Reset requires a confirmed signed-out, unlinked device. Sign-out checks for unsynced changes and clears the working copy. It does not erase cloud history. Avoid sharing a browser profile for sensitive workouts.

### Implementation and verification

Sync checks the server's updated_at revision before writing and checks local data again after network waits. Offline edits retry on reconnect, visibility changes and a foreground timer. A cold start with an unknown baseline and different data requires review. The service worker only serves preinstalled app assets. The database schema and cloud permissions are unchanged.

GitHub Actions runs the test suite on pull requests, checks JavaScript syntax and checks patch whitespace.

Before release, test on a disposable account in Safari and the installed iPhone app. Log two sets, leave one unchecked and set intensity to 8. Check both review and finish, then reopen history and verify the rating, set flags and notes. Start offline, log a set, reconnect, and verify the completed session from another device. Create conflicting edits on two devices and confirm that both backup files import correctly. Check account switching, email confirmation, password recovery, and upgrade from existing 30.0 and 30.1 caches. Verify that a separate account cannot read the first account's records.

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
