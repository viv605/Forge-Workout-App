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
