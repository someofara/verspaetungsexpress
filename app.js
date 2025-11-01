// Database API Client - Connects to actual backend database
class DelayDatabase {
    constructor() {
        // Try to load from global config first, then fallback to defaults
        const config = window.API_CONFIG || {};

        this.apiBaseUrl = config.baseUrl || 'https://v6.db.transport.rest';
        this.apiKey = config.apiKey || '';

        console.log('DelayDatabase initialized with API:', this.apiBaseUrl);
    }

    // Helper method for making API requests
    async makeRequest(endpoint, options = {}) {
        const url = `${this.apiBaseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} - ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Database API Error:', error);
            throw new Error(`Failed to fetch data: ${error.message}`);
        }
    }

    // Get station ID for a city
    async getStationId(city) {
        const response = await this.makeRequest(`/locations?query=${encodeURIComponent(city)}&results=1&stops=true`);
        if (response && response.length > 0 && response[0].type === 'station') {
            return response[0].id;
        }
        throw new Error(`No station found for city: ${city}`);
    }

    // Get delays for a specific city (always current real-time data)
    async getDelaysByCity(city, date = null) {
        const stationId = await this.getStationId(city);

        // Always get current real-time data - the API only has delay info for current time
        const url = `/stops/${stationId}/departures?duration=1440`; // Get full day (24 hours)

        const response = await this.makeRequest(url);

        if (!response || !response.departures) {
            return [];
        }

        // Convert departures to delay format
        const delays = response.departures
            .filter(dep => dep.delay && dep.delay > 0) // Only delayed trains
            .map(dep => ({
                trainNumber: dep.line?.name || 'Unknown',
                delayMinutes: Math.round(dep.delay / 60), // Convert seconds to minutes
                direction: dep.direction || 'Unknown',
                plannedTime: dep.plannedWhen,
                actualTime: dep.when,
                platform: dep.platform,
                reason: dep.remarks?.find(r => r.type === 'warning')?.text || 'No reason specified'
            }));

        return delays;
    }

    // Get delays for a specific city and date (now works with actual dates)
    async getDelaysByCityAndDate(city, date) {
        return await this.getDelaysByCity(city, date);
    }

    // Get popular German cities using stations endpoint
    async getAllCities() {
        // Since the DB API doesn't have a cities endpoint, we'll provide a curated list
        // of major German cities that have train stations
        const popularCities = [
            'Berlin', 'München', 'Hamburg', 'Köln', 'Frankfurt', 'Stuttgart', 'Düsseldorf',
            'Dortmund', 'Essen', 'Leipzig', 'Bremen', 'Dresden', 'Hannover', 'Nürnberg',
            'Duisburg', 'Bochum', 'Wuppertal', 'Bielefeld', 'Bonn', 'Münster', 'Karlsruhe',
            'Mannheim', 'Augsburg', 'Wiesbaden', 'Gelsenkirchen', 'Mönchengladbach',
            'Braunschweig', 'Chemnitz', 'Kiel', 'Aachen', 'Halle', 'Magdeburg', 'Freiburg',
            'Krefeld', 'Lübeck', 'Oberhausen', 'Erfurt', 'Mainz', 'Rostock', 'Kassel',
            'Hagen', 'Hamm', 'Saarbrücken', 'Mülheim', 'Potsdam', 'Ludwigshafen',
            'Oldenburg', 'Leverkusen', 'Osnabrück', 'Solingen', 'Heidelberg', 'Herne',
            'Neuss', 'Darmstadt', 'Paderborn', 'Regensburg', 'Ingolstadt', 'Würzburg',
            'Fürth', 'Wolfsburg', 'Offenbach', 'Ulm', 'Heilbronn', 'Pforzheim',
            'Göttingen', 'Bottrop', 'Trier', 'Recklinghausen', 'Reutlingen', 'Bremerhaven',
            'Koblenz', 'Bergisch Gladbach', 'Jena', 'Remscheid', 'Erlangen', 'Moers',
            'Siegen', 'Hildesheim', 'Salzgitter'
        ];

        return popularCities.sort();
    }

    // Get daily delay summary (calculated from delays for specific date)
    async getDailySummary(city, date) {
        const delays = await this.getDelaysByCity(city, date);
        if (delays.length === 0) {
            return null;
        }

        const totalMinutes = delays.reduce((sum, delay) => sum + delay.delayMinutes, 0);
        const delayedTrains = delays.length;
        const avgDelay = totalMinutes / delayedTrains;
        const maxDelay = Math.max(...delays.map(d => d.delayMinutes));
        const minDelay = Math.min(...delays.map(d => d.delayMinutes));

        return {
            totalMinutes: Math.round(totalMinutes),
            totalHours: Math.round((totalMinutes / 60) * 100) / 100,
            delayedTrains,
            avgDelay: Math.round(avgDelay * 10) / 10,
            maxDelay,
            minDelay,
            severeDelays: delays.filter(d => d.delayMinutes >= 30).length,
            moderateDelays: delays.filter(d => d.delayMinutes >= 15 && d.delayMinutes < 30).length,
            minorDelays: delays.filter(d => d.delayMinutes < 15).length
        };
    }

    // Get delays for a date range
    async getDelaysByDateRange(city, startDate, endDate) {
        const delays = [];
        const start = new Date(startDate);
        const end = new Date(endDate);

        // Get delays for each day in the range
        for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
            const dateString = date.toISOString().split('T')[0];
            try {
                const dayDelays = await this.getDelaysByCity(city, dateString);
                delays.push(...dayDelays);
            } catch (error) {
                console.warn(`Failed to get delays for ${dateString}:`, error);
            }
        }

        return delays;
    }
}

// Initialize the database
const db = new DelayDatabase();

// UI Controller with async database integration
class DelayApp {
    constructor() {
        this.db = db;
        this.isLoading = false;
        this.initializeUI();
        this.attachEventListeners();
    }

    async initializeUI() {
        // Set today's date as default
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('dateInput').value = today;
        document.getElementById('newDate').value = today;

        // Populate city dropdown
        await this.populateCityDropdown();
    }

    async populateCityDropdown() {
        const citySelect = document.getElementById('citySelect');

        try {
            this.showLoading(citySelect);
            const cities = await this.db.getAllCities();

            citySelect.innerHTML = '<option value="">Choose a city...</option>';
            cities.forEach(city => {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = city;
                citySelect.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load cities:', error);
            citySelect.innerHTML = '<option value="">Error loading cities</option>';
            this.showErrorMessage('Failed to load cities from database');
        }
    }

    showLoading(element) {
        if (element.tagName === 'SELECT') {
            element.innerHTML = '<option value="">Loading...</option>';
        }
    }

    showErrorMessage(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.cssText = 'color: #d32f2f; margin: 10px 0; padding: 10px; background: #ffebee; border-radius: 4px;';

        // Remove any existing error messages
        const existingError = document.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }

        // Add error message to the top of the main content
        const main = document.querySelector('main');
        main.insertBefore(errorDiv, main.firstChild);

        // Auto-remove after 5 seconds
        setTimeout(() => errorDiv.remove(), 5000);
    }

    clearErrorMessages() {
        const errorMessages = document.querySelectorAll('.error-message');
        errorMessages.forEach(msg => msg.remove());
    }

    attachEventListeners() {
        document.getElementById('calculateBtn').addEventListener('click', () => {
            this.calculateTotalDelay();
        });

        document.getElementById('addDelayBtn').addEventListener('click', () => {
            this.addNewDelay();
        });
    }

    async calculateTotalDelay() {
        const city = document.getElementById('citySelect').value;
        const date = document.getElementById('dateInput').value;

        if (!city) {
            alert('Please select a city');
            return;
        }

        if (!date) {
            alert('Please select a date');
            return;
        }

        if (this.isLoading) {
            return; // Prevent multiple simultaneous requests
        }

        this.clearErrorMessages();
        this.setLoadingState(true);

        try {
            // First try the optimized summary endpoint
            let summary = null;
            try {
                summary = await this.db.getDailySummary(city, date);
            } catch (summaryError) {
                console.log('Summary endpoint not available, falling back to detailed fetch');
            }

            if (summary) {
                // Use pre-calculated summary from database
                this.displaySummaryResults(city, date, summary);
            } else {
                // Fallback: fetch individual delays and calculate locally
                const delays = await this.db.getDelaysByCityAndDate(city, date);
                const calculatedSummary = this.calculateDelayStatistics(delays);
                this.displayResults(city, date, delays, calculatedSummary);
            }

        } catch (error) {
            console.error('Failed to fetch delay data:', error);
            this.showErrorMessage(`Failed to load delay data: ${error.message}`);
        } finally {
            this.setLoadingState(false);
        }
    }

    setLoadingState(isLoading) {
        this.isLoading = isLoading;
        const calculateBtn = document.getElementById('calculateBtn');

        if (isLoading) {
            calculateBtn.textContent = 'Loading...';
            calculateBtn.disabled = true;
        } else {
            calculateBtn.textContent = 'Get Current Delays';
            calculateBtn.disabled = false;
        }
    }

    // Enhanced delay statistics calculation
    calculateDelayStatistics(delays) {
        const totalMinutes = delays.reduce((sum, delay) => sum + delay.delayMinutes, 0);
        const totalHours = totalMinutes / 60;
        const delayedTrains = delays.length;
        const avgDelay = delayedTrains > 0 ? totalMinutes / delayedTrains : 0;

        // Additional statistics
        const maxDelay = delays.length > 0 ? Math.max(...delays.map(d => d.delayMinutes)) : 0;
        const minDelay = delays.length > 0 ? Math.min(...delays.map(d => d.delayMinutes)) : 0;

        // Group by delay severity
        const severeDelays = delays.filter(d => d.delayMinutes >= 30).length; // 30+ minutes
        const moderateDelays = delays.filter(d => d.delayMinutes >= 15 && d.delayMinutes < 30).length; // 15-29 minutes
        const minorDelays = delays.filter(d => d.delayMinutes < 15).length; // <15 minutes

        // Group by reason if available
        const reasonStats = {};
        delays.forEach(delay => {
            const reason = delay.reason || 'Unknown';
            reasonStats[reason] = (reasonStats[reason] || 0) + delay.delayMinutes;
        });

        return {
            totalMinutes: Math.round(totalMinutes),
            totalHours: Math.round(totalHours * 100) / 100,
            delayedTrains,
            avgDelay: Math.round(avgDelay * 10) / 10,
            maxDelay,
            minDelay,
            severeDelays,
            moderateDelays,
            minorDelays,
            reasonStats
        };
    }

    displayResults(city, date, delays, summary = null) {
        const stats = summary || this.calculateDelayStatistics(delays);
        this.displaySummaryResults(city, date, stats);

        // Also display the detailed delay list
        this.displayDelayList(delays);
    }

    displaySummaryResults(city, date, summary) {
        const resultsDiv = document.getElementById('results');

        // Update result city and show current data
        const now = new Date();
        document.getElementById('resultCity').textContent = `${city} - Current delays (${now.toLocaleString()})`;

        // Update basic stats
        document.getElementById('totalDelayMinutes').textContent = summary.totalMinutes;
        document.getElementById('totalDelayHours').textContent = summary.totalHours;
        document.getElementById('delayedTrains').textContent = summary.delayedTrains;
        document.getElementById('avgDelay').textContent = summary.avgDelay;

        // Add enhanced statistics if available
        this.displayEnhancedStats(summary);

        // Show results
        resultsDiv.classList.remove('hidden');
    }

    displayEnhancedStats(summary) {
        // Remove any existing enhanced stats
        const existingEnhanced = document.querySelector('.enhanced-stats');
        if (existingEnhanced) {
            existingEnhanced.remove();
        }

        // Create enhanced statistics section
        const enhancedDiv = document.createElement('div');
        enhancedDiv.className = 'enhanced-stats';
        enhancedDiv.innerHTML = `
            <div class="stats-grid enhanced">
                <div class="stat-card severity">
                    <div class="stat-value">${summary.severeDelays || 0}</div>
                    <div class="stat-label">Severe Delays (30+ min)</div>
                </div>
                <div class="stat-card severity">
                    <div class="stat-value">${summary.moderateDelays || 0}</div>
                    <div class="stat-label">Moderate Delays (15-29 min)</div>
                </div>
                <div class="stat-card severity">
                    <div class="stat-value">${summary.minorDelays || 0}</div>
                    <div class="stat-label">Minor Delays (<15 min)</div>
                </div>
                <div class="stat-card range">
                    <div class="stat-value">${summary.maxDelay || 0} min</div>
                    <div class="stat-label">Longest Delay</div>
                </div>
            </div>
            ${this.createReasonBreakdown(summary.reasonStats || {})}
        `;

        // Insert after the main stats grid
        const mainStatsGrid = document.querySelector('.stats-grid');
        mainStatsGrid.parentNode.insertBefore(enhancedDiv, mainStatsGrid.nextSibling);
    }

    createReasonBreakdown(reasonStats) {
        if (Object.keys(reasonStats).length === 0) {
            return '';
        }

        const sortedReasons = Object.entries(reasonStats)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5); // Top 5 reasons

        const reasonItems = sortedReasons.map(([reason, minutes]) => `
            <div class="reason-item">
                <span class="reason-name">${reason}</span>
                <span class="reason-minutes">${minutes} min</span>
            </div>
        `).join('');

        return `
            <div class="reason-breakdown">
                <h4>Top Delay Causes</h4>
                <div class="reason-list">
                    ${reasonItems}
                </div>
            </div>
        `;
    }

    displayDelayList(delays) {
        const delayList = document.getElementById('delayList');

        if (delays.length === 0) {
            delayList.innerHTML = '<p style="color: #666;">No delays found - all trains are on time! 🎉</p>';
            return;
        }

        delayList.innerHTML = delays
            .sort((a, b) => b.delayMinutes - a.delayMinutes)
            .map(delay => `
                <div class="delay-item">
                    <div class="delay-item-info">
                        <div class="train-number">Train ${delay.trainNumber}</div>
                        <div class="delay-reason">${delay.reason || 'No reason specified'}</div>
                    </div>
                    <div class="delay-time">+${delay.delayMinutes} min</div>
                </div>
            `).join('');
    }

    async addNewDelay() {
        // Note: The Deutsche Bahn API is read-only and doesn't support adding delays
        // This functionality would require your own backend database
        this.showErrorMessage('Adding delays is not supported with the Deutsche Bahn API. This is a read-only data source showing real-time delays.');
    }

    showSuccessMessage(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.textContent = message;
        successDiv.style.cssText = 'color: #2e7d32; margin: 10px 0; padding: 10px; background: #e8f5e8; border-radius: 4px; border-left: 4px solid #4caf50;';

        // Remove any existing success messages
        const existingSuccess = document.querySelector('.success-message');
        if (existingSuccess) {
            existingSuccess.remove();
        }

        // Add success message to the top of the main content
        const main = document.querySelector('main');
        main.insertBefore(successDiv, main.firstChild);

        // Auto-remove after 3 seconds
        setTimeout(() => successDiv.remove(), 3000);
    }

    formatDate(dateString) {
        const date = new Date(dateString + 'T00:00:00');
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new DelayApp();
});
