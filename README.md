# FOIA Control Center

A single-page public records request manager for journalists. Log requests, draft plain-language descriptions, generate formal FOIA letters with Claude, and track agency responses with deadlines and document uploads.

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

### FOIA Creation
- **Request log** — left sidebar lists every saved request (agency, status badge, description preview, date)
- **Draft editor** — agency, jurisdiction (all 50 states + DC + Federal), email, date range, description with character count
- **Letter generation** — demo template letters work without an API key; add your Anthropic API key in Settings for live AI generation via `claude-sonnet-4-20250514`
- **Letter view** — editable letter, status control, Copy, Mark Sent, Open in Mail

### Tracking
- **Active requests** — non-draft requests sorted by response due date
- **Deadline tracking** — sent date, response due, statutory deadline, and days-remaining indicator
- **Notes** — agency contact, extensions, follow-up calls
- **File uploads** — attach agency correspondence (stored in localStorage as data URLs, max 2 MB per file)

### Reporter profile
On first visit you’ll be asked for full name, title, outlet/publication, and email. Saved under `reporterProfile` in localStorage and included in every generated letter. Use the **Settings** gear icon anytime to edit your profile or add an Anthropic API key.

## Open in Mail (macOS)

1. Generate a letter and switch to the **Letter** tab.
2. Click **Open in Mail** — a read-only `mailto:` URL appears below the toolbar.
3. Click the URL field to select all, press **Cmd+C**, paste into your browser address bar, and press Enter. Apple Mail opens with recipient, subject, and body pre-filled.

This copy-paste approach avoids browser navigation issues that can blank the page when opening long `mailto:` links directly.

## API key (optional for testing)

**Without an API key:** **Generate Formal Request** produces a demo letter from your draft fields so you can test the full workflow.

**With an API key:** open **Settings** (gear icon) and paste your Anthropic API key. Letters are then generated live via the Messages API.

You can also set `VITE_ANTHROPIC_API_KEY` in a `.env` file — Settings overrides this when a key is saved locally.

During development, Vite proxies `/v1` to `https://api.anthropic.com`. Production builds call the API directly.

## Data storage

All data stays in your browser:

| Key | Contents |
|-----|----------|
| `foiaRequests` | Array of saved requests (including attachments) |
| `reporterProfile` | Your reporter profile |
| `anthropicApiKey` | Your Anthropic API key (optional) |

Nothing is sent to a backend except the Anthropic API call when you generate a letter with a key configured.
