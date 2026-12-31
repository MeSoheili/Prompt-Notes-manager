<div align="center">

# Prompt & Notes Manager

**Save, organize and reuse your AI prompts and notes — right from a Chrome side panel.**

[![Chrome](https://img.shields.io/badge/Chrome-114%2B-4285F4?logo=googlechrome&logoColor=white)](https://www.google.com/chrome/)
[![License](https://img.shields.io/badge/License-MIT-emerald.svg)](#license)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-sky.svg)](https://developer.chrome.com/docs/extensions/develop/migrate)

A fast, focused library for the prompts you type every day. No accounts, no servers — your library lives in your browser and follows your Google account through Chrome Sync.

[Features](#features) · [Installation](#installation) · [Usage](#usage) · [Backup & Sync](#backup--sync) · [Development](#development)

</div>

---

## Why

If you work with AI assistants, you retype the same prompts over and over — the code reviewer, the email rewriter, the weekly planner. Prompt & Notes Manager keeps them one click away, neatly organized, with placeholders for the parts that change.

## Features

### Library & Organization

- **Prompts and notes in one panel** — open the side panel on any page, no tab switching.
- **Nested category paths** — organize with paths like `AI / Writing / Email`; the hierarchy shows on every card and the editor autocompletes folders as you type.
- **Tags** — add comma-separated tags to any item and filter by clicking a tag chip; counts show how many items use each tag.
- **Color labels & icons** — visually group items with six color labels and letter icons.
- **Pinning** — keep frequently used prompts at the top of the list; pin state survives backups and sync.
- **Starter library** — first launch seeds a few useful example prompts and notes so the panel isn't empty.

### Finding & Reusing

- **Instant search** — filter by keyword across titles, content, categories and tags as you type. `Ctrl+K` jumps to the search box.
- **One-click copy** — copy any item straight from the list.
- **`{{variable}}` placeholders** — write prompts like `Explain {{topic}} for {{audience}}`; copying opens a fill-in dialog so you never edit the prompt body itself.
- **Markdown preview** — notes render with full Markdown, including checklists.
- **Quick capture** — `Ctrl+N` starts a new note from anywhere in the panel.

### Data You Own

- **Chrome Sync** — opt in from Settings and your library follows your Chrome profile across devices. A footer indicator always shows whether you're synced or local-only.
- **Local-first fallback** — no Chrome Sync? Everything works and persists locally.
- **Backup export** — download the entire library as a JSON file at any time.
- **Duplicate-safe restore** — importing a backup merges without creating duplicates, preserving edits (newest wins) and pin state — or replace everything for a clean restore.
- **Light / dark theme** — follows your preference across sessions.

## Installation

### From source (developer mode)

1. Build the extension:

   ```bash
   npm install
   npm run build
   ```

2. Open `chrome://extensions` and enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `dist-extension/` folder.
4. Pin the extension, then click its icon — the side panel opens.

### Manual (pre-built)

The `dist-extension/` folder in this repository is a ready-to-load build: follow steps 2–4 above.

## Usage

| Action | How |
|---|---|
| Open the panel | Click the extension icon |
| New note | `Ctrl+N` or the **New** button |
| Jump to search | `Ctrl+K` |
| Copy with variables | Click copy — fill in the highlighted placeholders first |
| Organize | Set a category path like `Work / Email` in the editor |
| Filter by tag | Click a tag chip under the header |
| Pin to top | Click the pin icon on a card |
| Backup / restore | Settings (gear icon) → Save backup / Restore |

## Backup & Sync

**Chrome Sync** stores your library in your Google account's browser sync (encrypted in transit and at rest by Google). Enable it in Settings → *Connect Chrome sync*. On first connect, any locally saved items are merged into sync storage automatically.

**Backup files** are plain JSON you can read and version yourself:

```json
{
  "app": "prompt-notes-manager",
  "version": 1,
  "exportedAt": "2026-01-01T12:00:00.000Z",
  "pnm.items.v1": [ ... ]
}
```

> **Note:** Chrome Sync caps each stored item at 8 KB — very long prompts still work, but a single item over that limit won't upload. Backups have no size limit.

## Tech Stack

- [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vite.dev) with a dedicated extension build pipeline
- [Tailwind CSS](https://tailwindcss.com) + [lucide-react](https://lucide.dev) icons
- Chrome Manifest V3 side panel + `storage.sync` / `storage.local`

## Development

```bash
npm run dev            # web preview with hot reload
npm run build          # typecheck + web build + extension build (dist-extension/)
npm run typecheck      # TypeScript only
npm run lint           # ESLint
```

The extension build outputs to `dist-extension/` (manifest, side panel UI, service worker and icons). After any change, run `npm run build` and hit reload on the extension card in `chrome://extensions`.

## Privacy

Prompt & Notes Manager has **no servers and no analytics**. Your data never leaves your machine except through Chrome's own sync infrastructure (if you enable it) or a backup file you export yourself.

## Author

**Mehdi Soheili**

- GitHub: [@mesoheili](https://github.com/mesoheili)
- Email: [m.soheilipour@gmail.com](mailto:m.soheilipour@gmail.com)

## License

Released under the [MIT License](LICENSE).
