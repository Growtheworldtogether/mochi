# Mochi

A phone-first care tracker for a kitten: today's tasks with one-tap ticks, a health log, vet dates, phone alerts that
repeat until a task is done (free ntfy app), an alarm backup through an iPhone Shortcut, and a Scriptable home screen
widget. Built with Next.js for Vercel, with a free Turso database.

## Put it online

1. **Turso** (turso.tech, free): create a database, then copy its URL (starts with `libsql://`) and create a token.
2. **Vercel** (free): Add New, Project, import this repository. Before deploying, add three Environment Variables:
   - `TURSO_DATABASE_URL`: the URL from step 1
   - `TURSO_AUTH_TOKEN`: the token from step 1
   - `APP_SETUP_CODE`: any secret word; the setup page asks for it so nobody else can claim the app first
3. Deploy, open the site, and fill in the setup page.
4. In the app, Settings walks you through cron-job.org (the every-minute check that sends reminders), ntfy, the widget
   and the alarm Shortcut.

Updates: every push to `main` deploys by itself. In the app, Settings › Updates shows the running version, checks
GitHub for a newer one, and (with a deploy hook) can publish it with one tap. Optional environment variables:

- `DEPLOY_HOOK_URL`: a Vercel deploy hook for `main` (Settings › Git › Deploy Hooks), for the Update now button
- `GITHUB_TOKEN`: a read-only token, only if this repository is private

## On your own computer

    npm install
    npm run build && npm start     # uses a local file in .data/ instead of Turso
    npm test
