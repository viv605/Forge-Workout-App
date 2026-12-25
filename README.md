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


## Cloud accounts and sync (Build 30.0)

FORGE now includes an optional email/password account panel in Profile. The app uses Supabase Auth and the public publishable key; passwords are handled by Supabase Auth and are never stored in FORGE's workout database.

### Supabase configuration

Before enabling the account flow for users, configure the FORGE Supabase project's Authentication URL settings:

- Set the Site URL to the deployed FORGE URL: `https://viv605.github.io/forge-workout-app/`.
- Add that exact URL to the allowed Redirect URLs.
- Keep email/password authentication enabled and email confirmation enabled.
- Configure the email confirmation template to use the Supabase confirmation URL as documented by Supabase.

The browser app contains only the project URL and publishable key. The publishable key is intended for browser use; the database's row-level security policies are mandatory. Never place a service-role key in this repository or browser code.

### First sign-in and data handling

- Existing local workout data is not uploaded automatically without a choice.
- If the account has no cloud copy, the user can merge/upload the local data.
- If both local and cloud workouts exist, the user can merge or use the cloud copy. Using cloud data first stores a local safety backup.
- Workout sessions, routines, scheduled workouts, exercise library entries, achievements, favourites, profile preferences, and coach-program data are stored in the per-user JSON snapshot.
- Sync uses the row's `updated_at` value as a compare-and-swap guard. If another device has changed the cloud copy while this device also has unsynced changes, FORGE pauses and asks the user which copy to keep instead of silently overwriting newer data.
- The app checks for cloud changes when it becomes visible and periodically while open. Local changes are queued for automatic sync.

### Current scope and remaining work

This is the first client integration, not a production launch. It still needs browser/device testing, two-account isolation tests, email-confirmation testing, multi-device conflict testing, and a review of account deletion and recovery. ChatGPT workout-history access is a separate authenticated read-only integration and is not included in this build.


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
