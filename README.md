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
- **Letter generation** — demo template letters work out of the box (no API key); add your Anthropic API key in Settings for live AI generation via `claude-sonnet-4-20250514`
- **Letter view** — editable letter, status control, Copy, Mark Sent
- **Open in Mail** — user-clicked `mailto:` link opens your default mail client (Apple Mail on macOS) with recipient, subject, and body filled in

## Reporter profile

On first visit you’ll be asked for full name, title, outlet/publication, and email. This is saved locally and included in every generated letter as the signatory and fee waiver claimant. Use the **Settings** gear icon in the header to edit your profile or add an Anthropic API key when you’re ready for live generation.

## Open in Mail (macOS)

1. Generate a letter and switch to the **Letter** tab.
2. Click **Open in Mail** — Apple Mail opens with the draft ready (recipient, subject, and body pre-filled).
3. If the letter is very long (mailto URL exceeds ~2,000 characters), the one-click button is hidden. A read-only URL field appears instead — click it to select all, Cmd+C, and paste into your browser bar.

## API key (optional for testing)

**Without an API key:** clicking **Generate Formal Request** produces a demo letter from your draft fields so you can test the full workflow (letter view, Copy, Open in Mail, status tracking).

**With an API key:** open **Settings** (gear icon) and paste your Anthropic API key. Letters are then generated live via the Messages API.

You can also set `VITE_ANTHROPIC_API_KEY` in a `.env` file for builds — Settings overrides this when a key is saved locally.

During development, Vite proxies `/v1` to `https://api.anthropic.com`. Production builds call the API directly.

## Data storage

All data stays in your browser:

| Key | Contents |
|-----|----------|
| `foiaRequests` | Array of saved requests |
| `reporterProfile` | Your reporter profile |
| `anthropicApiKey` | Your Anthropic API key (optional) |

Nothing is sent to a backend except the Anthropic API call when you generate a letter.
