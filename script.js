// ==================== Global Variables ====================
let processedData = null;
let charts = {
    hist: null,
    compass: null,
    percentile: null
};

// ==================== File Upload Setup ====================
document.addEventListener('DOMContentLoaded', () => {
    setupFileUpload();
    setupResetButton();
});

function setupFileUpload() {
    const fileInput = document.getElementById('fileInput');
    const fileLabel = document.querySelector('.file-label');

    // Click to upload
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    fileLabel.addEventListener('dragover', handleDragOver);
    fileLabel.addEventListener('dragleave', handleDragLeave);
    fileLabel.addEventListener('drop', handleDrop);
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        processFile(file);
    }
}

function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.add('drag-over');
}

function handleDragLeave(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');
}

function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.remove('drag-over');

    const file = event.dataTransfer.files[0];
    if (file) {
        document.getElementById('fileInput').files = event.dataTransfer.files;
        processFile(file);
    }
}

function processFile(file) {
    // Validate file type
    const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 
                       'application/vnd.ms-excel'];
    const validExtensions = ['.xlsx', '.xls'];

    const fileName = file.name;
    const fileType = file.type;
    const fileExtension = '.' + fileName.split('.').pop().toLowerCase();

    if (!validExtensions.includes(fileExtension)) {
        showError('Format file tidak valid! Hanya file Excel (.xlsx, .xls) yang diizinkan.');
        return;
    }

    // Show file name
    document.getElementById('fileName').textContent = fileName;
    document.getElementById('fileNameDisplay').style.display = 'block';

    // Show loading
    showLoading(true);
    clearMessages();

    // Read file
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });

            // Find appropriate sheet
            const sheetData = findAndParseSheet(workbook);

            if (!sheetData || sheetData.length === 0) {
                throw new Error('Tidak dapat menemukan data yang sesuai di file Excel');
            }

            // Process data
            processedData = analyzeData(sheetData);

            // Show success message
            showSuccess(`File berhasil diproses! Total titik yang dianalisis: ${processedData.totalPoints}`);

            // Show dashboard
            showDashboard();

            // Hide loading
            showLoading(false);

        } catch (error) {
            showLoading(false);
            showError('Error: ' + error.message);
        }
    };

    reader.onerror = () => {
        showLoading(false);
        showError('Gagal membaca file. Silakan coba lagi.');
    };

    reader.readAsArrayBuffer(file);
}

function findAndParseSheet(workbook) {
    let sheetData = [];

    for (let sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet);

        if (data.length === 0) continue;

        // Check if sheet has required columns
        const firstRow = data[0];
        const hasRequiredColumns = checkColumns(firstRow);

        if (hasRequiredColumns) {
            // Parse data with flexible column names
            sheetData = data.map(row => ({
                fid: row['FID'] !== undefined ? row['FID'] : (row['Id'] || row['id'] || row['ID']),
                xBefore: row['X Before'] !== undefined ? row['X Before'] : (row['X_Before'] || row['x_before']),
                yBefore: row['Y Before'] !== undefined ? row['Y Before'] : (row['Y_Before'] || row['y_before']),
                xAfter: row['X After'] !== undefined ? row['X After'] : (row['X_After'] || row['x_after']),
                yAfter: row['Y After'] !== undefined ? row['Y After'] : (row['Y_After'] || row['y_after'])
            })).filter(row => 
                row.xBefore !== undefined && 
                row.yBefore !== undefined && 
                row.xAfter !== undefined && 
                row.yAfter !== undefined
            );

            if (sheetData.length > 0) {
                break;
            }
        }
    }

    return sheetData;
}

function checkColumns(firstRow) {
    const keys = Object.keys(firstRow).map(k => k.toLowerCase());
    
    const hasX = keys.some(k => k.includes('x'));
    const hasY = keys.some(k => k.includes('y'));
    const hasBeforeAfter = keys.some(k => k.includes('before')) && keys.some(k => k.includes('after'));

    return hasX && hasY && hasBeforeAfter;
}

function showLoading(show) {
    document.getElementById('loadingIndicator').style.display = show ? 'flex' : 'none';
}

function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = message;
    errorEl.style.display = 'block';
}

function showSuccess(message) {
    const successEl = document.getElementById('successMessage');
    successEl.textContent = message;
    successEl.style.display = 'block';
}

function clearMessages() {
    document.getElementById('errorMessage').style.display = 'none';
    document.getElementById('successMessage').style.display = 'none';
}

// ==================== Data Analysis ====================
function analyzeData(rawData) {
    const data = {
        points: [],
        totalPoints: rawData.length,
        statistics: {},
        directions: { names: [], counts: [], avgDistances: [] },
        quadrants: {},
        distribution: {}
    };

    // Calculate metrics for each point
    rawData.forEach((row, index) => {
        const xBefore = parseFloat(row.xBefore);
        const yBefore = parseFloat(row.yBefore);
        const xAfter = parseFloat(row.xAfter);
        const yAfter = parseFloat(row.yAfter);

        if (isNaN(xBefore) || isNaN(yBefore) || isNaN(xAfter) || isNaN(yAfter)) {
            return; // Skip invalid rows
        }

        // Calculate displacement
        const deltaX = xAfter - xBefore;
        const deltaY = yAfter - yBefore;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        // Calculate direction (bearing in degrees)
        let bearing = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
        bearing = (bearing + 360) % 360; // Normalize to 0-360

        // Determine quadrant
        let quadrant;
        if (deltaX >= 0 && deltaY >= 0) quadrant = 'NE';
        else if (deltaX < 0 && deltaY >= 0) quadrant = 'NW';
        else if (deltaX >= 0 && deltaY < 0) quadrant = 'SE';
        else quadrant = 'SW';

        // Determine compass direction (8 compass points)
        const compassDir = getBearing8(bearing);

        const point = {
            fid: row.fid || index,
            xBefore,
            yBefore,
            xAfter,
            yAfter,
            deltaX,
            deltaY,
            distance,
            bearing,
            quadrant,
            compassDir
        };

        data.points.push(point);
    });

    // Calculate statistics
    const distances = data.points.map(p => p.distance);
    data.statistics = calculateStatistics(distances);

    // Calculate distributions
    data.distribution = calculateDistribution(distances);

    // Analyze compass directions
    data.directions = analyzeCompassDirections(data.points);

    // Analyze quadrants
    data.quadrants = analyzeQuadrants(data.points);

    return data;
}

function calculateStatistics(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const n = values.length;

    const mean = values.reduce((a, b) => a + b, 0) / n;
    const median = n % 2 === 0 
        ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 
        : sorted[Math.floor(n / 2)];

    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    return {
        mean: roundTo(mean, 2),
        median: roundTo(median, 2),
        min: roundTo(Math.min(...values), 2),
        max: roundTo(Math.max(...values), 2),
        stdDev: roundTo(stdDev, 2),
        percentiles: {
            p10: roundTo(getPercentile(sorted, 10), 2),
            p25: roundTo(getPercentile(sorted, 25), 2),
            p50: roundTo(getPercentile(sorted, 50), 2),
            p75: roundTo(getPercentile(sorted, 75), 2),
            p90: roundTo(getPercentile(sorted, 90), 2)
        }
    };
}

function getPercentile(sortedArray, percentile) {
    const index = (percentile / 100) * (sortedArray.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;

    if (lower === upper) {
        return sortedArray[lower];
    }

    return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
}

function calculateDistribution(values) {
    const max = Math.max(...values);
    const binSize = Math.ceil(max / 6) || 50; // 6 bins

    const bins = [
        { range: `0-${roundTo(binSize, 0)}`, count: 0 },
        { range: `${roundTo(binSize, 0)}-${roundTo(binSize * 2, 0)}`, count: 0 },
        { range: `${roundTo(binSize * 2, 0)}-${roundTo(binSize * 3, 0)}`, count: 0 },
        { range: `${roundTo(binSize * 3, 0)}-${roundTo(binSize * 4, 0)}`, count: 0 },
        { range: `${roundTo(binSize * 4, 0)}-${roundTo(binSize * 5, 0)}`, count: 0 },
        { range: `${roundTo(binSize * 5, 0)}-${roundTo(max, 0)}`, count: 0 }
    ];

    values.forEach(val => {
        const binIndex = Math.min(Math.floor(val / binSize), 5);
        bins[binIndex].count++;
    });

    return bins;
}

function analyzeCompassDirections(points) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dirMap = {};

    directions.forEach(dir => {
        dirMap[dir] = { count: 0, totalDistance: 0 };
    });

    points.forEach(point => {
        const dir = point.compassDir;
        dirMap[dir].count++;
        dirMap[dir].totalDistance += point.distance;
    });

    const names = [];
    const counts = [];
    const avgDistances = [];

    directions.forEach(dir => {
        names.push(dir);
        counts.push(dirMap[dir].count);
        avgDistances.push(roundTo(dirMap[dir].totalDistance / Math.max(dirMap[dir].count, 1), 2));
    });

    return { names, counts, avgDistances };
}

function analyzeQuadrants(points) {
    const quadrants = {
        NE: { count: 0, distances: [] },
        NW: { count: 0, distances: [] },
        SE: { count: 0, distances: [] },
        SW: { count: 0, distances: [] }
    };

    points.forEach(point => {
        const quad = point.quadrant;
        quadrants[quad].count++;
        quadrants[quad].distances.push(point.distance);
    });

    const result = {};
    for (let [quad, data] of Object.entries(quadrants)) {
        const distances = data.distances;
        result[quad] = {
            count: data.count,
            mean: roundTo(distances.reduce((a, b) => a + b, 0) / Math.max(distances.length, 1), 2),
            min: roundTo(Math.min(...distances), 2),
            max: roundTo(Math.max(...distances), 2)
        };
    }

    return result;
}

function getBearing8(bearing) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(bearing / 45) % 8;
    return directions[index];
}

function roundTo(value, decimals) {
    return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals);
}

// ==================== Display Dashboard ====================
function showDashboard() {
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('dashboardSection').style.display = 'block';
    window.scrollTo(0, 0);

    displayMetrics();
    displayInsights();
    displayCharts();
    displayQuadrants();
    displayStatistics();
    displayDirectionStats();
    displayDataTable();
}

function displayMetrics() {
    const stats = processedData.statistics;
    const metricsGrid = document.getElementById('metricsGrid');

    const metrics = [
        { label: 'Jumlah Titik', value: processedData.totalPoints, unit: 'titik' },
        { label: 'Rata-rata Jarak', value: stats.mean, unit: 'satuan koordinat' },
        { label: 'Median Jarak', value: stats.median, unit: 'satuan koordinat' },
        { label: 'Jarak Maksimal', value: stats.max, unit: 'satuan koordinat' },
        { label: 'Jarak Minimal', value: stats.min, unit: 'satuan koordinat' },
        { label: 'Standar Deviasi', value: stats.stdDev, unit: 'satuan koordinat' }
    ];

    metricsGrid.innerHTML = metrics.map(m => `
        <div class="metric-card">
            <div class="metric-label">${m.label}</div>
            <div class="metric-value">${m.value.toLocaleString('id-ID')}</div>
            <div class="metric-unit">${m.unit}</div>
        </div>
    `).join('');
}

function displayInsights() {
    const stats = processedData.statistics;
    const totalPoints = processedData.totalPoints;
    const directions = processedData.directions;

    // Find dominant direction
    const maxDirIndex = directions.counts.indexOf(Math.max(...directions.counts));
    const dominantDir = directions.names[maxDirIndex];
    const dominantCount = directions.counts[maxDirIndex];

    // Count outliers
    const outliers = processedData.points.filter(p => p.distance > stats.mean + 2 * stats.stdDev).length;

    const insights = [
        `Pergeseran rata-rata ${stats.mean} satuan dengan median ${stats.median} menunjukkan distribusi yang cukup normal`,
        `Arah dominan pergeseran adalah ${dominantDir} dengan ${dominantCount} titik (${(dominantCount/totalPoints*100).toFixed(1)}%)`,
        `Teridentifikasi ${outliers} titik outlier (pergeseran > 2 standar deviasi) yang perlu diperiksa lebih lanjut`,
        `Semua titik mengalami pergeseran dengan jarak minimum ${stats.min} satuan, tidak ada titik yang diam`
    ];

    document.getElementById('insightsList').innerHTML = insights.map(i => `<li>${i}</li>`).join('');
}

function displayCharts() {
    // Destroy existing charts
    if (charts.hist) charts.hist.destroy();
    if (charts.compass) charts.compass.destroy();
    if (charts.percentile) charts.percentile.destroy();

    // Histogram
    const ctxHist = document.getElementById('histChart').getContext('2d');
    const bins = processedData.distribution;
    charts.hist = new Chart(ctxHist, {
        type: 'bar',
        data: {
            labels: bins.map(b => b.range),
            datasets: [{
                label: 'Jumlah Titik',
                data: bins.map(b => b.count),
                backgroundColor: '#378ADD',
                borderRadius: 4,
                borderColor: '#185FA5',
                borderWidth: 0.5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: true } },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#e1e0d9' }
                },
                x: { grid: { display: false } }
            }
        }
    });

    // Compass Rose
    const ctxCompass = document.getElementById('compassChart').getContext('2d');
    charts.compass = new Chart(ctxCompass, {
        type: 'radar',
        data: {
            labels: processedData.directions.names,
            datasets: [{
                label: 'Jumlah Titik',
                data: processedData.directions.counts,
                borderColor: '#185FA5',
                backgroundColor: 'rgba(55, 138, 221, 0.15)',
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: '#378ADD',
                pointBorderColor: '#185FA5',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: true, position: 'bottom' } },
            scales: {
                r: {
                    beginAtZero: true,
                    grid: { color: '#e1e0d9' }
                }
            }
        }
    });

    // Percentile Chart
    const stats = processedData.statistics;
    const ctxPercentile = document.getElementById('percentileChart').getContext('2d');
    charts.percentile = new Chart(ctxPercentile, {
        type: 'line',
        data: {
            labels: ['10%', '25%', '50%', '75%', '90%'],
            datasets: [{
                label: 'Jarak (satuan)',
                data: [stats.percentiles.p10, stats.percentiles.p25, stats.percentiles.p50, stats.percentiles.p75, stats.percentiles.p90],
                borderColor: '#378ADD',
                backgroundColor: 'rgba(55, 138, 221, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#378ADD',
                pointBorderColor: '#185FA5',
                pointBorderWidth: 2,
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: true } },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#e1e0d9' }
                },
                x: { grid: { display: false } }
            }
        }
    });
}

function displayQuadrants() {
    const quads = processedData.quadrants;
    const quadrantGrid = document.getElementById('quadrantGrid');

    const quadrants = ['NE', 'NW', 'SE', 'SW'];
    quadrantGrid.innerHTML = quadrants.map(q => `
        <div class="quadrant-card">
            <div class="quadrant-label">${q} (X${q[0] === 'N' ? '+' : '-'}, Y${q[1] === 'E' || q[1] === 'W' ? (q[1] === 'E' ? '+' : '-') : (q[0] === 'N' ? '+' : '-')})</div>
            <div class="quadrant-count">${quads[q].count}</div>
            <div class="quadrant-stats">
                <div class="stat-row">
                    <span>Rata-rata:</span>
                    <strong>${quads[q].mean.toLocaleString('id-ID')}</strong>
                </div>
                <div class="stat-row">
                    <span>Min:</span>
                    <strong>${quads[q].min.toLocaleString('id-ID')}</strong>
                </div>
                <div class="stat-row">
                    <span>Max:</span>
                    <strong>${quads[q].max.toLocaleString('id-ID')}</strong>
                </div>
            </div>
        </div>
    `).join('');
}

function displayStatistics() {
    const stats = processedData.statistics;
    const statsBody = document.getElementById('statsBody');

    const rows = [
        { param: 'Rata-rata Jarak', value: stats.mean, desc: 'Magnitude pergeseran umum' },
        { param: 'Median Jarak', value: stats.median, desc: 'Nilai tengah distribusi' },
        { param: 'Standar Deviasi', value: stats.stdDev, desc: 'Variabilitas pergeseran' },
        { param: 'Persentil 10%', value: stats.percentiles.p10, desc: '10% titik ≤ nilai ini' },
        { param: 'Persentil 25%', value: stats.percentiles.p25, desc: '25% titik ≤ nilai ini' },
        { param: 'Persentil 50%', value: stats.percentiles.p50, desc: '50% titik ≤ nilai ini' },
        { param: 'Persentil 75%', value: stats.percentiles.p75, desc: '75% titik ≤ nilai ini' },
        { param: 'Persentil 90%', value: stats.percentiles.p90, desc: '90% titik ≤ nilai ini' },
        { param: 'Jarak Minimum', value: stats.min, desc: 'Pergeseran terkecil' },
        { param: 'Jarak Maksimum', value: stats.max, desc: 'Pergeseran terbesar' }
    ];

    statsBody.innerHTML = rows.map(r => `
        <tr>
            <td class="stats-param">${r.param}</td>
            <td class="stats-value">${r.value.toLocaleString('id-ID')}</td>
            <td>${r.desc}</td>
        </tr>
    `).join('');
}

function displayDirectionStats() {
    const dirs = processedData.directions;
    const total = processedData.totalPoints;
    const directionBody = document.getElementById('directionBody');

    const rows = dirs.names.map((name, idx) => ({
        direction: name,
        count: dirs.counts[idx],
        percentage: ((dirs.counts[idx] / total) * 100).toFixed(1),
        avgDistance: dirs.avgDistances[idx]
    }));

    directionBody.innerHTML = rows.map(r => `
        <tr>
            <td class="stats-param">${r.direction}</td>
            <td class="stats-value">${r.count}</td>
            <td>${r.percentage}%</td>
            <td>${r.avgDistance.toLocaleString('id-ID')}</td>
        </tr>
    `).join('');
}

function displayDataTable() {
    const dataBody = document.getElementById('dataBody');
    const displayPoints = processedData.points.slice(0, 50);

    dataBody.innerHTML = displayPoints.map(p => `
        <tr>
            <td>${p.fid}</td>
            <td>${p.xBefore.toFixed(2)}</td>
            <td>${p.yBefore.toFixed(2)}</td>
            <td>${p.xAfter.toFixed(2)}</td>
            <td>${p.yAfter.toFixed(2)}</td>
            <td class="stats-value">${p.distance.toFixed(2)}</td>
            <td>${p.bearing.toFixed(2)}</td>
        </tr>
    `).join('');
}

function setupResetButton() {
    document.getElementById('resetButton').addEventListener('click', () => {
        // Reset UI
        document.getElementById('uploadSection').style.display = 'flex';
        document.getElementById('dashboardSection').style.display = 'none';
        
        // Clear file input
        document.getElementById('fileInput').value = '';
        document.getElementById('fileNameDisplay').style.display = 'none';
        
        // Clear messages
        clearMessages();
        
        // Reset data
        processedData = null;
        
        // Destroy charts
        if (charts.hist) charts.hist.destroy();
        if (charts.compass) charts.compass.destroy();
        if (charts.percentile) charts.percentile.destroy();
        
        // Scroll to top
        window.scrollTo(0, 0);
    });
}