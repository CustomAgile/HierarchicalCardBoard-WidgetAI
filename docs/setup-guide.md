# Setup Guide

End-to-end setup for the **Hierarchical Card Board** widget — auth, dev harness,
auto-deploy. Adapted from the shared `widget-ai` setup guide.

## Prerequisites

- Node 18+ and npm
- A Rally workspace and project you can access
- A Rally API key (instructions below)

## 1. Generate a Rally API key

1. Sign in to Rally.
2. Open the API key page: **<https://rally1.rallydev.com/#/api_key>** (or click your avatar → API Keys).
3. Click **Create**, give the key a name (e.g. `widget-dev`), pick the workspaces it can access, and copy the full key. It starts with `_` and is ~43 chars long.
4. Treat it like a password — don't paste it into anything that gets committed.

## 2. Configure auth (pick one)

The Vite dev server proxies `/slm/*` (WSAPI) to Rally. It needs a server URL and an API key.
You have two options — they are read in this order, first non-empty value wins:

### Option A — `auth.json` (per-widget, gitignored)

Create `auth.json` in the widget folder:

```json
{
  "server": "https://rally1.rallydev.com",
  "apiKey": "_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

`auth.json` is in the root `.gitignore`, so it never gets committed.

### Option B — environment variables / `.env.local`

Set them in your shell or in a gitignored `.env.local` in the widget folder:

```dotenv
RALLY_SERVER=https://rally1.rallydev.com
RALLY_API_KEY=_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

> **Restart `npm run dev` after changing either source.** Vite reads them at startup.

## 3. Run the dev server

```bash
npm run dev
```

The terminal prints a URL (default `http://localhost:5175`). Open it in any browser.
The widget renders with the bundled mock data by default.

To use live Rally data from the dev server, add `?live=true` to the URL:

```
http://localhost:5175/?live=true
```

## 4. What the board shows

The board renders User Stories grouped by their parent Feature (configurable to Epic via
Edit Mode settings). Each group is collapsible. Stories are spread across four kanban columns:
**Defined**, **In-Progress**, **Completed**, **Accepted**.

Mock data includes:
- 4 parent Features with 20 stories distributed across all four columns
- Blocked stories (red ⊘ banner with reason text)
- Ready stories (✓ Ready label)
- Unparented stories in a "(No Feature)" group
- Stories with and without owners and plan estimates

## 5. Edit Mode settings

Click the gear icon in the DevHarness toolbar (or in Rally's Custom View "Edit" mode) to open
the widget settings panel:

| Setting | Default | Description |
|---------|---------|-------------|
| Parent Item Type | Feature | Groups stories by Feature or Epic |
| Additional Filter | (none) | Extra WSAPI filter applied to story fetch |
| Show unparented stories | checked | Show/hide stories with no parent |

## 6. Deploy to Rally

```bash
npx widget-ai deploy
```

What it does, in order:

1. Runs `vite build` — emits a single `dist/app.js` IIFE with all styles inlined.
2. Wraps it in a minimal HTML doc that loads React from a CDN.
3. Reads `rally.config.json` for the widget name.
4. Reads `auth.json` for credentials.
5. Creates or updates a Custom View in your Rally workspace.
6. Prints the Rally URL where the deployed widget can be opened.

> **Deploy requires `auth.json`** — it does not read env vars.

## 7. Iterate

| Task | Command / action |
|------|------------------|
| Edit a component | `src/App.tsx` or `src/components/` — Vite hot-reloads on save |
| Open the settings UI | DevHarness → Gear button |
| Production build | `npm run build` |
| Mock build | `npm run build:mock` |
| Deploy to Rally | `npx widget-ai deploy` |

---

## Reference

- [Widget README](../README.md) — features, source map, settings reference
- [widget-ai docs](https://github.com/CustomAgile/widget-ai) — SDK reference
