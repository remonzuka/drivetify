// Drivetify - Options Page Logic

// Default settings
const DEFAULTS = {
    theme: 'system', // 'light', 'dark', 'system'
    filesPerPage: 5,
    autoRefresh: 0, // minutes, 0 = disabled
    defaultSort: 'size-desc'
};

// Initialize on load
document.addEventListener('DOMContentLoaded', loadSettings);

// Load settings from chrome.storage.sync
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get(Object.keys(DEFAULTS));
        const settings = { ...DEFAULTS, ...result };

        // Apply theme
        applyTheme(settings.theme);

        // Set UI values
        document.getElementById('darkModeToggle').classList.toggle('active', settings.theme === 'dark');
        document.getElementById('systemThemeToggle').classList.toggle('active', settings.theme === 'system');
        document.getElementById('filesPerPage').value = settings.filesPerPage;
        document.getElementById('autoRefresh').value = settings.autoRefresh;
        document.getElementById('defaultSort').value = settings.defaultSort;

        // Add event listeners
        setupEventListeners(settings);
    } catch (error) {
        console.error('Failed to load settings:', error);
        showStatus('Failed to load settings', 'error');
    }
}

// Apply theme to document
function applyTheme(theme) {
    const html = document.documentElement;
    if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        html.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
        html.setAttribute('data-theme', theme);
    }
}

// Setup event listeners
function setupEventListeners(settings) {
    // Dark mode toggle
    document.getElementById('darkModeToggle').addEventListener('click', async () => {
        const newTheme = settings.theme === 'dark' ? 'system' : 'dark';
        await saveSetting('theme', newTheme);
        settings.theme = newTheme;
        applyTheme(newTheme);
        updateThemeToggles(newTheme);
        showStatus('Theme saved', 'success');
    });

    // System theme toggle
    document.getElementById('systemThemeToggle').addEventListener('click', async () => {
        const newTheme = settings.theme === 'system' ? 'light' : 'system';
        await saveSetting('theme', newTheme);
        settings.theme = newTheme;
        applyTheme(newTheme);
        updateThemeToggles(newTheme);
        showStatus('Theme saved', 'success');
    });

    // Files per page
    document.getElementById('filesPerPage').addEventListener('change', async (e) => {
        await saveSetting('filesPerPage', parseInt(e.target.value));
        settings.filesPerPage = parseInt(e.target.value);
        showStatus('Settings saved', 'success');
    });

    // Auto refresh
    document.getElementById('autoRefresh').addEventListener('change', async (e) => {
        const val = Math.max(0, Math.min(1440, parseInt(e.target.value) || 0));
        e.target.value = val;
        await saveSetting('autoRefresh', val);
        settings.autoRefresh = val;
        showStatus('Settings saved', 'success');
    });

    // Default sort
    document.getElementById('defaultSort').addEventListener('change', async (e) => {
        await saveSetting('defaultSort', e.target.value);
        settings.defaultSort = e.target.value;
        showStatus('Settings saved', 'success');
    });

    // Clear data
    document.getElementById('clearDataBtn').addEventListener('click', async () => {
        if (confirm('Clear all stored settings and cached data? This cannot be undone.')) {
            await chrome.storage.sync.clear();
            await chrome.storage.local.clear();
            showStatus('All data cleared', 'success');
            setTimeout(() => loadSettings(), 500);
        }
    });

    // Revoke token
    document.getElementById('revokeTokenBtn').addEventListener('click', async () => {
        if (confirm('Revoke Google Drive access? You will need to sign in again next time.')) {
            try {
                await chrome.identity.removeCachedAuthToken({ token: '' });
                // Note: Full revocation requires server-side, but this clears local cache
                showStatus('Token cleared. Sign in again on next scan.', 'success');
            } catch (error) {
                showStatus('Failed to revoke token', 'error');
            }
        }
    });

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (settings.theme === 'system') {
            applyTheme('system');
        }
    });
}

function updateThemeToggles(theme) {
    document.getElementById('darkModeToggle').classList.toggle('active', theme === 'dark');
    document.getElementById('systemThemeToggle').classList.toggle('active', theme === 'system');
}

// Save a single setting
async function saveSetting(key, value) {
    try {
        await chrome.storage.sync.set({ [key]: value });
    } catch (error) {
        console.error('Failed to save setting:', error);
        showStatus('Failed to save', 'error');
    }
}

// Show status message
function showStatus(message, type) {
    const el = document.getElementById('statusText');
    el.textContent = message;
    el.className = 'status-text ' + type;
    setTimeout(() => {
        el.textContent = '';
        el.className = 'status-text';
    }, 3000);
}