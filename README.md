# Drive Storage Visualizer

A beautiful Chrome Extension that visualizes your Google Drive storage usage with interactive charts, file listings, and a thermal receipt-style summary of your largest files.

![Drive Storage Visualizer](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-green)
![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- 🔐 **Secure OAuth2** — Uses Chrome Identity API, no credentials stored
- 📊 **Storage Quota Visualization** — Progress bar with used/total/percentage
- 📈 **Interactive Doughnut Chart** — 5 categories: Videos, Images, Documents, Archives, Other
- 📁 **Paginated File List** — Top 1000 largest files, 5 per page with sorting
- 🧾 **Thermal Receipt Modal** — Top 10 largest files as a printable receipt
- 🌙 **Dark Mode** — System preference detection + manual toggle
- 🔄 **Multi-Account Support** — Properly switches between Google accounts

## Installation

### From Chrome Web Store (Coming Soon)
*Will be available on the Chrome Web Store*

### Developer Mode (Current)

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/drive-visual.git
   cd drive-visual
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (top right toggle)

4. Click **Load unpacked** and select the `drive-visual` folder

5. Pin the extension to your toolbar for easy access

## Usage

1. Click the extension icon in your toolbar
2. Click **"Analyze Drive"** — you'll be prompted to sign in with Google
3. Grant permission to view Drive metadata (read-only)
4. View your storage breakdown, chart, and largest files
5. Click **"View Receipt"** for a printable thermal receipt of your top 10 files
6. Toggle **🌙/☀️** in the header for dark/light mode

## Multi-Account Support

The extension properly handles multiple Google accounts:
- Open Drive with Account A → Extension shows Account A's storage
- Open new tab with Account B → Click extension → Automatically switches to Account B
- No manual sign-out needed — it detects the active account

## Permissions

| Permission | Purpose |
|------------|---------|
| `identity` | Chrome Identity API for OAuth2 |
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
- **CSS Custom Properties** for theming

## Project Structure

```
drive-visual/
├── manifest.json       # Extension manifest (V3)
├── popup.html          # Popup UI + inline CSS
├── popup.js            # Main logic (auth, API, charts, UI)
├── chart.js            # Chart.js v4.5.1 (bundled)
└── README.md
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

## Known Issues (v1.0)

- File list pagination has minor ID mismatch (fixed in dev)
- Receipt modal has minor rendering bugs (fixed in dev)
- Chart.js bundled locally (large file) — could use CDN

## Roadmap

- [ ] Storage history / trends chart
- [ ] Folder size analysis (treemap)
- [ ] Duplicate file detection
- [ ] Export to CSV/JSON/PDF
- [ ] Settings page (page size, categories, theme)
- [ ] Keyboard shortcuts
- [ ] TypeScript migration
- [ ] Unit/integration tests

## License

MIT License — feel free to use, modify, distribute.

## Acknowledgments

- [Chart.js](https://www.chartjs.org/) — Beautiful charts
- [Chrome Identity API](https://developer.chrome.com/docs/extensions/reference/identity/) — Secure OAuth
- [Google Drive API](https://developers.google.com/drive/api) — Storage data