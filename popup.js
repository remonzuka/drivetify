let chartInstance = null;
let allDriveFiles = []; // Holds all fetched files
let currentPage = 0;
const filesPerPage = 5; // How many show at once in the main list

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

    let categories = { "Videos": 0, "Images": 0, "Documents": 0, "Archives": 0, "Other": 0 };
    allDriveFiles = []; // Reset the global array

    files.forEach(file => {
        if (!file.size) return;
        let sizeBytes = parseInt(file.size);

        // Categorize for the Doughnut Chart
        let type = file.mimeType;
        if (type.includes('video')) categories["Videos"] += sizeBytes;
        else if (type.includes('image')) categories["Images"] += sizeBytes;
        else if (type.includes('pdf') || type.includes('document')) categories["Documents"] += sizeBytes;
        else if (type.includes('zip') || type.includes('rar') || type.includes('tar')) categories["Archives"] += sizeBytes;
        else categories["Other"] += sizeBytes;

        // Push every valid file into our global array for pagination and receipt
        allDriveFiles.push({ name: file.name, size: sizeBytes, link: file.webViewLink });
    });

    currentPage = 0; // Reset to page 1 on new scan
    renderFileList();

    // Unhide the Receipt button now that data is ready
    document.getElementById('showReceiptBtn').classList.remove('hidden');

    drawChart(categories);
}

// --- UI RENDERING ---
function renderFileList() {
    const listEl = document.getElementById('largestFilesList');
    listEl.innerHTML = '';

    const start = currentPage * filesPerPage;
    const end = start + filesPerPage;
    const filesToShow = allDriveFiles.slice(start, end);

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
    document.getElementById('nextBtn').disabled = end >= allDriveFiles.length;

    const totalPages = Math.ceil(allDriveFiles.length / filesPerPage);
    document.getElementById('pageInfo').textContent = `Page ${currentPage + 1} / ${totalPages}`;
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
                backgroundColor: ['#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'],
                borderWidth: 2,
                borderColor: '#ffffff',
                hoverOffset: 4
            }]
        },
        options: {
            cutout: '70%',
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right', labels: { color: '#475569', font: { family: '-apple-system', size: 11 }, usePointStyle: true, boxWidth: 8 } },
                tooltip: { callbacks: { label: function (context) { return ` ${context.label}: ${formatBytes(context.raw)}`; } } }
            }
        }
    });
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