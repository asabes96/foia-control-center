# FOIA Control Center

A single-page public records request manager for journalists. Track requests, draft plain-language descriptions, generate formal FOIA letters with Claude, and open them in Apple Mail with one click.

## Quick start

```bash
cd ~/foia-control-center
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build for production

```bash
npm run build
npm run preview
```

Static files are output to `dist/`.

## Features

- **Request log** — sidebar with agency, status, preview, and date; persisted in `localStorage`
- **Draft editor** — agency, jurisdiction (all 50 states + DC + Federal), email, date range, description with character count
- **Letter generation** — calls Anthropic `claude-sonnet-4-20250514` via the Messages API (auth handled by your environment’s proxy)
- **Letter view** — editable letter, status control, copy, mark sent
- **Open in Mail** — clickable `mailto:` link opens your default mail client (Apple Mail on macOS) with recipient, subject, and body filled in

## Reporter profile

On first visit you’ll be asked for name, title, outlet, and email. This is saved locally and included in every generated letter. Use **Edit profile** in the header to change it later.

## Open in Mail (macOS)

1. Generate a letter and switch to the **Letter** tab.
2. Click **Open in Mail** — Apple Mail should open with the draft ready.
3. If the letter is very long, the one-click link may be disabled (browsers limit `mailto:` URL length to roughly 2,000 characters). Use **Copy letter** or **Copy mailto link** instead.

## API / proxy

During development, Vite proxies `/v1` to `https://api.anthropic.com`. No API key is stored in this app; your environment must provide authentication (e.g. Cursor or a corporate proxy).

Production builds call `https://api.anthropic.com/v1/messages` directly when not in dev mode.

## Data storage

All data stays in your browser:

| Key | Contents |
|-----|----------|
| `foiaRequests` | Array of saved requests |
| `foiaReporter` | Your reporter profile |

Nothing is sent to a backend except the Anthropic API call when you generate a letter.
