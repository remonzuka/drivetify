let chartInstance = null;
let allDriveFiles = []; // Holds all fetched files
let currentPage = 0;
const filesPerPage = 5; // How many show at once in the main list
let currentFilter = 'all'; // Category filter: 'all', 'Videos', 'Images', 'Documents', 'Archives', 'Other'
let searchQuery = ''; // Search filter

// --- THEME HANDLING ---
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeToggle(savedTheme);
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('theme')) {
            const newTheme = e.matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            updateThemeToggle(newTheme);
            if (chartInstance) drawChart(getChartData());
        }
    });
}

function updateThemeToggle(theme) {
    const btn = document.getElementById('themeToggle');
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeToggle(newTheme);
    if (chartInstance) drawChart(getChartData());
}

function getChartData() {
    // Recalculate categories from current files
    let categories = { "Videos": 0, "Images": 0, "Documents": 0, "Archives": 0, "Other": 0 };
    allDriveFiles.forEach(file => {
        // We need mimeType for categorization, but we only stored name, size, link
        // We'll need to store mimeType too or recategorize
    });
    // For now, return the last drawn chart data
    return chartInstance?.data?.datasets?.[0]?.data || [0,0,0,0,0];
}

// --- MAIN ACTION BUTTON ---
document.getElementById('analyzeBtn').addEventListener('click', () => {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('results').classList.add('hidden');
    document.getElementById('analyzeBtn').disabled = true;

    chrome.identity.getAuthToken({ interactive: true }, function (token) {
        if (chrome.runtime.lastError || !token) {
            alert("Auth failed: " + chrome.runtime.lastError.message);
            resetUI();
            return;
        }
        fetchDriveData(token);
    });
});

// --- PAGINATION LISTENERS ---
document.getElementById('prevBtn').addEventListener('click', () => {
    if (currentPage > 0) {
        currentPage--;
        renderFileList();
    }
});

document.getElementById('nextBtn').addEventListener('click', () => {
    if ((currentPage + 1) * filesPerPage < allDriveFiles.length) {
        currentPage++;
        renderFileList();
    }
});

// --- RECEIPT MODAL LISTENERS ---
document.getElementById('showReceiptBtn').addEventListener('click', () => {
    generateReceipt();
    document.getElementById('receiptModal').classList.remove('hidden');
});

document.getElementById('closeReceiptBtn').addEventListener('click', () => {
    document.getElementById('receiptModal').classList.add('hidden');
});

// --- THEME TOGGLE ---
document.getElementById('themeToggle').addEventListener('click', toggleTheme);

// --- SEARCH & FILTER LISTENERS ---
document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    currentPage = 0;
    renderFileList();
});

document.getElementById('categoryFilter').addEventListener('change', (e) => {
    currentFilter = e.target.value;
    currentPage = 0;
    renderFileList();
});

// --- EXPORT CSV ---
document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);

// --- INIT THEME ON LOAD ---
initTheme();

// --- HELPER FUNCTIONS ---
function resetUI() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('analyzeBtn').disabled = false;
}

function formatBytes(bytes, decimals = 1) {
    if (!+bytes) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// --- API FETCHING ---
async function fetchDriveData(token) {
    try {
        // 1. Fetch Total Quota
        const aboutRes = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const aboutData = await aboutRes.json();
        if (aboutData.error) throw new Error(aboutData.error.message);

        // 2. Fetch up to 1000 of the largest files
        const filesRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=files(name,mimeType,size,webViewLink)&pageSize=1000&orderBy=quotaBytesUsed desc', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const filesData = await filesRes.json();
        if (filesData.error) throw new Error(filesData.error.message);

        processData(aboutData.storageQuota, filesData.files);
    } catch (error) {
        console.error(error);
        document.getElementById('loading').innerHTML = `<p style="color:#ef4444;">Error: ${error.message}</p>`;
    }
}

// --- DATA PROCESSING ---
function processData(quota, files) {
    // Update Quota Bar
    const used = parseInt(quota.usage) || 0;
    const limit = parseInt(quota.limit) || (15 * 1024 * 1024 * 1024);
    const percent = Math.min((used / limit) * 100, 100).toFixed(1);

    document.getElementById('quotaUsed').textContent = `${formatBytes(used)} used`;
    document.getElementById('quotaTotal').textContent = formatBytes(limit);
    document.getElementById('quotaFill').style.width = `${percent}%`;

    allDriveFiles = []; // Reset the global array

    files.forEach(file => {
        if (!file.size) return;
        let sizeBytes = parseInt(file.size);

        // Push every valid file into our global array for pagination and receipt
        allDriveFiles.push({ name: file.name, size: sizeBytes, link: file.webViewLink, mimeType: file.mimeType });
    });

    currentPage = 0; // Reset to page 1 on new scan
    renderFileList();

    // Unhide the Receipt button now that data is ready
    document.getElementById('showReceiptBtn').classList.remove('hidden');

    drawChart(getChartCategories());
}

// --- UI RENDERING ---
function renderFileList() {
    const listEl = document.getElementById('largestFilesList');
    listEl.innerHTML = '';

    // Apply filters
    let filteredFiles = allDriveFiles.filter(f => {
        // Search filter
        if (searchQuery && !f.name.toLowerCase().includes(searchQuery)) return false;
        // Category filter
        if (currentFilter !== 'all') {
            const type = f.mimeType;
            let category = 'Other';
            if (type.includes('video')) category = 'Videos';
            else if (type.includes('image')) category = 'Images';
            else if (type.includes('pdf') || type.includes('document')) category = 'Documents';
            else if (type.includes('zip') || type.includes('rar') || type.includes('tar')) category = 'Archives';
            if (category !== currentFilter) return false;
        }
        return true;
    });

    const start = currentPage * filesPerPage;
    const end = start + filesPerPage;
    const filesToShow = filteredFiles.slice(start, end);

    filesToShow.forEach(f => {
        listEl.innerHTML += `
      <li class="file-item">
        <a href="${f.link}" target="_blank" class="file-name" title="${f.name}">${f.name}</a>
        <span class="file-size">${formatBytes(f.size)}</span>
      </li>`;
    });

    // Handle Button States and Visibility
    document.getElementById('paginationControls').classList.remove('hidden');
    document.getElementById('prevBtn').disabled = currentPage === 0;
    document.getElementById('nextBtn').disabled = end >= filteredFiles.length;

    const totalPages = Math.ceil(filteredFiles.length / filesPerPage);
    document.getElementById('pageInfo').textContent = `Page ${currentPage + 1} / ${totalPages}`;
}

function getChartCategories() {
    let categories = { "Videos": 0, "Images": 0, "Documents": 0, "Archives": 0, "Other": 0 };
    allDriveFiles.forEach(file => {
        let type = file.mimeType;
        if (type.includes('video')) categories["Videos"] += file.size;
        else if (type.includes('image')) categories["Images"] += file.size;
        else if (type.includes('pdf') || type.includes('document')) categories["Documents"] += file.size;
        else if (type.includes('zip') || type.includes('rar') || type.includes('tar')) categories["Archives"] += file.size;
        else categories["Other"] += file.size;
    });
    return categories;
}

function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        return ['#60a5fa', '#34d399', '#fbbf24', '#f87171', '#a78bfa'];
    }
    return ['#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];
}

function getChartBorderColor() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? '#1f2937' : '#ffffff';
}

function drawChart(data) {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('results').classList.remove('hidden');
    document.getElementById('analyzeBtn').disabled = false;

    const ctx = document.getElementById('storageChart').getContext('2d');

    // Destroy old chart if you click analyze twice
    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(data),
            datasets: [{
                data: Object.values(data),
                backgroundColor: getChartColors(),
                borderWidth: 2,
                borderColor: getChartBorderColor(),
                hoverOffset: 4
            }]
        },
        options: {
            cutout: '70%',
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim(),
                        font: { family: '-apple-system', size: 11 },
                        usePointStyle: true,
                        boxWidth: 8
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return ` ${context.label}: ${formatBytes(context.raw)}`;
                        }
                    }
                }
            }
        }
    });

    // Setup chart click handler for category filtering
    setupChartClickHandler();
}

// --- RECEIPT GENERATION ---
function generateReceipt() {
    const today = new Date();
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('rcptDate').textContent = today.toLocaleDateString('en-US', dateOptions).toUpperCase();
    document.getElementById('rcptOrder').textContent = Math.floor(Math.random() * 9000) + 1000;

    // Get Top 10 files
    const top10 = allDriveFiles.slice(0, 10);
    document.getElementById('rcptCount').textContent = top10.length;

    // Set Total Space Used (from the main UI calculation)
    document.getElementById('rcptTotal').textContent = document.getElementById('quotaUsed').textContent.replace(' used', '');

    // Inject Items into the Receipt Modal
    const itemsContainer = document.getElementById('receiptItems');
    itemsContainer.innerHTML = '';

    top10.forEach((file, index) => {
        // Strip file extensions to make it look cleaner like song names
        let cleanName = file.name.split('.').slice(0, -1).join('.') || file.name;

        // Add "0" padding to numbers less than 10 so it aligns perfectly
        let qty = (index + 1).toString().padStart(2, '0');

        itemsContainer.innerHTML += `
      <div class="receipt-row">
        <span class="receipt-item-name">${qty}&nbsp;&nbsp;${cleanName}</span>
        <span class="receipt-item-size">${formatBytes(file.size, 0)}</span>
      </div>
    `;
    });
}

// --- EXPORT CSV ---
function exportCSV() {
    // Apply same filters
    let filteredFiles = allDriveFiles.filter(f => {
        if (searchQuery && !f.name.toLowerCase().includes(searchQuery)) return false;
        if (currentFilter !== 'all') {
            const type = f.mimeType;
            let category = 'Other';
            if (type.includes('video')) category = 'Videos';
            else if (type.includes('image')) category = 'Images';
            else if (type.includes('pdf') || type.includes('document')) category = 'Documents';
            else if (type.includes('zip') || type.includes('rar') || type.includes('tar')) category = 'Archives';
            if (category !== currentFilter) return false;
        }
        return true;
    });

    const headers = ['Name', 'Size (Bytes)', 'Size (Human)', 'Category', 'Link'];
    const rows = filteredFiles.map(f => {
        let category = 'Other';
        const type = f.mimeType;
        if (type.includes('video')) category = 'Videos';
        else if (type.includes('image')) category = 'Images';
        else if (type.includes('pdf') || type.includes('document')) category = 'Documents';
        else if (type.includes('zip') || type.includes('rar') || type.includes('tar')) category = 'Archives';
        return [`"${f.name.replace(/"/g, '""')}"`, f.size, formatBytes(f.size), category, f.link];
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `drive-files-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
}

// --- CHART LEGEND CLICK HANDLER ---
function setupChartClickHandler() {
    if (!chartInstance) return;
    const canvas = document.getElementById('storageChart');
    canvas.style.cursor = 'pointer';
    canvas.onclick = (e) => {
        const points = chartInstance.getElementsAtEventForMode(e, 'nearest', { intersect: true }, true);
        if (points.length > 0) {
            const index = points[0].index;
            const labels = chartInstance.data.labels;
            const category = labels[index];
            currentFilter = currentFilter === category ? 'all' : category;
            currentPage = 0;
            document.getElementById('categoryFilter').value = currentFilter;
            renderFileList();
        }
    };
}