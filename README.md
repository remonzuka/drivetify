# Drivetify

A Chrome extension for visualizing Google Drive storage usage, designed for both individual users and organizational deployments.

## Overview

Drivetify helps users and organizations visualize their Google Drive storage consumption through interactive charts, file listings, and thermal receipt-style summaries. Built with privacy in mind—all data processing occurs within the browser, and no credentials are stored on external servers.

## Features

| Feature | Description |
|---------|-------------|
| 🔐 **Secure OAuth2 Authentication** | Uses Chrome Identity API; no credentials stored or transmitted externally |
| 📊 **Storage Quota Visualization** | Progress bar showing used/total storage with percentage |
| 📈 **Interactive Doughnut Chart** | 5 categories: Videos, Images, Documents, Archives, Other |
| 📁 **Paginated File List** | Top 1000 largest files, sortable and filterable by category |
| 🧾 **Thermal Receipt Modal** | Printable-style summary of top 10 largest files |
| 🌙 **Dark/Light Theme** | System preference detection + manual toggle with persistent storage |
| 🔄 **Multi-Account Support** | Automatic active account detection across Google accounts |
| 📥 **CSV Export** | Export filtered file lists to CSV format |

## Screenshots

![Drivetify Popup](https://img.shields.io/badge/Popup%20UI-Charts%20%26%20Lists-green)
![Drivetify Dark Mode](https://img.shields.io/badge/Dark%20Mode-Supported-lightgrey)

## Installation

### Developer Mode (Current)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (top right toggle)
4. Click **Load unpacked** and select the `drive-visual` folder
5. Pin the extension to your toolbar for easy access

### From Chrome Web Store (Coming Soon)

*Will be available on the Chrome Web Store for enterprise deployment.*

## Usage

1. Click the Drivetify icon in your Chrome toolbar
2. Click **"Analyze Drive"** — you'll be prompted to sign in with Google
3. Grant permission to view Drive metadata (read-only access only)
4. View your storage breakdown, interactive chart, and largest files
5. Click **"View Receipt"** for a thermal receipt of your top 10 files
6. Toggle **🌙/☀️** in the header for dark/light mode

### Multi-Account Support

The extension properly handles multiple Google accounts:
- Open Drive with Account A → Extension shows Account A's storage
- Open new tab with Account B → Click extension → Automatically switches to Account B
- No manual sign-out needed — it detects the active account

## Permissions

| Permission | Purpose |
|------------|---------|
| `identity` | Chrome Identity API for OAuth2 authentication |
| `https://www.googleapis.com/auth/drive.metadata.readonly` | Read file metadata (names, sizes, MIME types) — **no file content access** |

## Privacy

- **No data leaves your browser** — All API calls go directly to Google
- **No analytics, no tracking, no external servers**
- **Read-only access** — Cannot modify, delete, or download your files
- **Token cached by Chrome** — Securely managed by Chrome Identity API

## Tech Stack

- **Manifest V3** Chrome Extension
- **Chrome Identity API** + **Google Drive API v3**
- **Chart.js v4.5.1** for visualizations
- **Vanilla JavaScript** (ES Modules)
- **CSS Custom Properties** for theming (light/dark mode)

## Project Structure

```
drive-visual/
├── manifest.json       # Extension manifest (V3), OAuth config, popup entry
├── popup.html          # Popup UI + inline CSS (charts, lists, receipt modal)
├── popup.js            # Main logic (auth flow, Drive API, charts, UI logic)
├── chart.js            # Chart.js v4.5.1 bundled (MIT licensed)
├── options.html        # Settings/options page UI
└── options.js          # Settings management via chrome.storage.sync
```

## Development

### Prerequisites

- Chrome/Edge/Brave (Chromium-based)
- Google Cloud Console project with OAuth2 client ID

### Setup for Development

1. Create a Google Cloud project
2. Enable **Google Drive API**
3. Create **OAuth 2.0 Client ID** (Chrome Extension type)
4. Update `manifest.json` with your `client_id`:
   ```json
   "oauth2": {
     "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
     "scopes": ["https://www.googleapis.com/auth/drive.metadata.readonly"]
   }
   ```
5. Load unpacked extension (see Installation)

### Key Files

| File | Purpose |
|------|---------|
| `manifest.json` | Permissions, OAuth config, popup entry |
| `popup.html` | UI structure + CSS (CSS custom properties for theming) |
| `popup.js` | Auth flow, Drive API calls, Chart.js rendering, UI logic |
| `chart.js` | Chart.js v4.5.1 bundled (MIT licensed) |
| `options.html` | Settings page UI |
| `options.js` | Settings management via chrome.storage.sync |

## Known Issues

- Chart.js bundled locally (~63KB) — could use CDN for production
- File list pagination has minor ID mismatch (fixed in dev)
- Receipt modal has minor rendering bugs (fixed in dev)

## Roadmap

- [ ] Storage history / trends chart
- [ ] Folder size analysis (treemap)
- [ ] Duplicate file detection
- [ ] Export to CSV/JSON/PDF
- [ ] Settings page customization (page size, categories, theme)
- [ ] Keyboard shortcuts
- [ ] TypeScript migration
- [ ] Unit/integration tests

## License

MIT License — feel free to use, modify, distribute for organizational and personal use.

## Acknowledgments

- [Chart.js](https://www.chartjs.org/) — Beautiful charts
- [Chrome Identity API](https://developer.chrome.com/docs/extensions/reference/identity/) — Secure OAuth
- [Google Drive API](https://developers.google.com/drive/api) — Storage data