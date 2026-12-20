# health notes

A workout tracker for the browser: weekly plan, day detail, set checkboxes, progress bars,
plus rest timer, records, streaks, workout mode, body and food log, and optional sync.
Plain HTML, CSS and JavaScript. No build step.

## Run it

The service worker and sync need a real web server (not `file://`):

```bash
cd health-notes
python3 -m http.server 8000
# open http://localhost:8000
```

Deploy by uploading the folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages).

Without any setup, everything is saved in the browser (localStorage). Use **Settings → Backup** to export a file.

## Turn on sync (Supabase)

1. Create a free project at supabase.com. Pick the **Singapore** region (closest to Vietnam).
2. **SQL Editor → New query**: paste `supabase/schema.sql` and run it. This creates the table,
   turns on Row Level Security (each user can only touch their own row) and caps each row at 200 KB.
3. **Authentication → URL Configuration**: set *Site URL* to your deployed address, and add it
   (plus `http://localhost:8000` for testing) under *Redirect URLs*.
4. **Authentication → Sign In / Providers → Email**: keep it on and keep *Confirm email* on.
5. Optional, recommended: **Authentication → Emails → Magic link** template, add `{{ .Token }}`
   so the email also carries a code. Then you can sign in on a phone even if the link opens in another browser.
6. **Project Settings → API Keys**: copy the *Project URL* and the **publishable** key into `config.js`.
   Never copy the `service_role` / secret key into the site: it skips every security rule.

### Protect against bots (recommended before sharing the site)

- **Authentication → Attack Protection → CAPTCHA**: choose Cloudflare Turnstile, paste the Turnstile
  *secret* key there, then put the Turnstile *site* key in `config.js` as `turnstileSiteKey`.
- **Authentication → Rate Limits**: the defaults are fine; lower the email limit if you see spam.
- The free plan never bills you; if it is flooded it hits its limits instead. On Pro, keep the spend cap on.
- Free projects pause after about a week without use; restore them from the dashboard.

### How sync behaves

- The app always saves locally first, so it works offline at the gym.
- When signed in it pulls on open (and when you come back to the tab) and pushes 1.5 s after a change.
- If two devices both changed, the copy with the newer change time wins.
- The first time you sign in on a device that already has data, it asks which copy to keep.

## Files

- `index.html`, `styles.css`: the page and its look.
- `js/strings.js`: every piece of interface text. Add a `vi` block here to translate.
- `js/data.js`: plan templates, rainy-day workout, food presets, Vietnamese holidays (lunar dates are hard-coded through 2028; check them each year).
- `js/store.js`: saved state, progress, streaks, achievements.
- `js/sync.js`: Supabase sign-in and sync.
- `js/app.js`: views, actions, workout mode, timer, share card, plate calculator.
- `sw.js`, `manifest.webmanifest`, `icon.svg`: offline support and install to home screen.

## Keyboard

`1–5` tabs · `← →` previous or next day / week · `Space` tick the next set · `W` workout mode · `T` today · `?` help
