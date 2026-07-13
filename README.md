# Better Bookmarks — v0.2

Save open tabs as a named **Stack**, attach notes to any link, import from
JSON/plain text or your existing Chrome bookmarks, and browse everything in
a full-page dashboard. Still no account or backend — everything lives in
`chrome.storage.local` on this device for now.

Sharing buttons are wired into the UI but intentionally stubbed — clicking
one explains why (needs a tiny backend, coming next) instead of pretending
to work.

## How to run it (Chrome, ~2 minutes)

1. Unzip this folder somewhere permanent (don't leave it in Downloads —
   Chrome needs the folder to keep existing on disk).
2. Open Chrome and go to `chrome://extensions`
3. Turn on **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select this `better-bookmarks` folder
6. Pin the extension (puzzle-piece icon in toolbar → pin) so it's easy to open
7. Click the icon — you should see your real bookmarks, searchable and
   filterable by folder

## What's in this version

- **Popup** — quick search across everything, "Capture open tabs" (names
  and saves every tab in the current window as a Stack), and buttons to jump
  into the full dashboard.
- **Dashboard** (click the expand icon, or it opens automatically on
  import/capture) — sidebar of all your Stacks, a card grid for links with
  an editable note field per card, and:
  - **Capture open tabs** as a new Stack
  - **Import all bookmarks** — pulls your existing Chrome bookmarks in,
    one Stack per folder, so they get notes and everything else too
  - **Paste / import JSON** — paste a JSON array of `{url, title, note}`,
    or just plain URLs one per line
- **Custom scrollbars** and a small hand-built icon set throughout.

## Why laptop-to-laptop already works

Nothing extra needed — Chrome's built-in bookmark sync (tied to your Google
sign-in) already keeps things in sync at the OS level, and "Import all
bookmarks" pulls that into this richer system whenever you want.

## What's next: real sharing between people

The share buttons on links and Stacks currently explain themselves instead
of pretending to work. The plan we agreed on: no full login — just a
display name plus a short code. The other person types the code in and
pulls that Stack straight into their own extension. That requires a small
Supabase project (a hosted Postgres database with a generous free tier) so
there's somewhere for the code to actually point to. We'll set that up
together when you're ready.

## File map

- `manifest.json` — extension config & permissions (`bookmarks`, `tabs`, `storage`)
- `popup.html` / `popup.js` / `popup.css` — the toolbar popup
- `dashboard.html` / `dashboard.js` / `dashboard.css` — the full-page view
- `lib/storage.js` — shared data layer (Stacks + Links, all local for now)
- `lib/icons.js` — shared inline SVG icon set
- `lib/common.css` — shared theme, buttons, modals, custom scrollbar
