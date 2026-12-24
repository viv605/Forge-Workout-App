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
