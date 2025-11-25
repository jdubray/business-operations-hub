/**
 * Tax Filing Feature Module
 * Handles parsing and submission of tax data from multiple sources
 */
(function() {
    // Feature state
    let currentSource = 'pos';
    const parsedDataStore = {
        pos: null,
        doordash: null,
        ubereats: null,
        grubhub: null
    };

    // DOM element references (populated on render)
    let elements = {};

    // Configuration
    const sourceTitles = {
        pos: 'POS System Data',
        doordash: 'DoorDash Data',
        ubereats: 'UberEats Data',
        grubhub: 'Grubhub Data'
    };

    const fieldConfig = {
        pos: [
            { key: 'grossSales', label: 'Gross Sales' },
            { key: 'netSales', label: 'Net Sales' },
            { key: 'serviceCharge', label: 'Service Charge' },
            { key: 'tips', label: 'Tips', class: 'tips' },
            { key: 'taxableRevenue', label: 'Taxable Revenue', class: 'taxable' },
            { key: 'taxCollected', label: 'Tax Collected', class: 'important' }
        ],
        doordash: [
            { key: 'grossSales', label: 'Gross Sales' },
            { key: 'subtotal', label: 'Subtotal' },
            { key: 'netTotal', label: 'Net Total', class: 'important' },
            { key: 'totalTips', label: 'Total Tips', class: 'tips' },
            { key: 'commissionFees', label: 'Commission & Fees' },
            { key: 'marketingSpend', label: 'Marketing Spend' },
            { key: 'adjustments', label: 'Adjustments' },
            { key: 'netSales', label: 'Net Sales (Taxable)', class: 'taxable' }
        ],
        ubereats: [
            { key: 'earnings', label: 'Earnings' },
            { key: 'marketing', label: 'Marketing' },
            { key: 'uberFees', label: 'Uber Fees' },
            { key: 'totalPayout', label: 'Total Payout', class: 'important' },
            { key: 'tips', label: 'Tips', class: 'tips' },
            { key: 'netSales', label: 'Net Sales (Taxable)', class: 'taxable' }
        ],
        grubhub: [
            { key: 'subtotal', label: 'Subtotal' },
            { key: 'restaurantTotal', label: 'Restaurant Total' },
            { key: 'netTotal', label: 'Net Total', class: 'important' },
            { key: 'tip', label: 'Tip', class: 'tips' },
            { key: 'commission', label: 'Commission' },
            { key: 'netSales', label: 'Net Sales (Taxable)', class: 'taxable' },
            { key: 'taxCollected', label: 'Tax Collected', class: 'important' }
        ]
    };

    // HTML Template
    function getTemplate() {
        return `
            <div class="feature-module" id="feature-tax-filing">
                <div class="source-selector">
                    <button class="source-btn active" data-source="pos">POS</button>
                    <button class="source-btn" data-source="doordash">DoorDash</button>
                    <button class="source-btn" data-source="ubereats">UberEats</button>
                    <button class="source-btn" data-source="grubhub">Grubhub</button>
                </div>

                <div class="month-selector">
                    <label for="tax-month-select">Month:</label>
                    <select id="tax-month-select">
                        <!-- Populated dynamically -->
                    </select>
                </div>

                <div class="input-section">
                    <h2 id="tax-current-source-title">POS System Data</h2>
                    <p class="instruction">Paste the raw data from your report below.</p>
                    <textarea id="tax-data-input" placeholder="Paste data here..."></textarea>
                    <div class="button-row">
                        <button id="tax-parse-btn">Parse Data</button>
                    </div>
                </div>

                <div class="submit-section">
                    <p id="tax-parsed-summary" class="hidden"></p>
                    <button id="tax-submit-all-btn" disabled>Submit All to Sheet</button>
                </div>

                <div id="tax-status-message" class="hidden"></div>

                <div id="tax-data-display" class="hidden">
                    <h3 id="tax-data-display-title">Parsed Data</h3>
                    <div id="tax-data-columns"></div>
                </div>
            </div>
        `;
    }

    // Helper functions
    function formatCurrency(value) {
        if (typeof value !== 'number') return value || '-';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(value);
    }

    function showStatus(message, type) {
        elements.statusMessage.textContent = message;
        elements.statusMessage.className = '';
        elements.statusMessage.classList.add(type);
    }

    function hideStatus() {
        elements.statusMessage.classList.add('hidden');
    }

    function updateSourceIndicators() {
        elements.sourceBtns.forEach(btn => {
            const source = btn.dataset.source;
            if (parsedDataStore[source]) {
                btn.classList.add('has-data');
            } else {
                btn.classList.remove('has-data');
            }
        });
        updateParsedSummary();
        updateSubmitAllButton();
    }

    function updateParsedSummary() {
        const parsed = Object.entries(parsedDataStore)
            .filter(([_, data]) => data !== null)
            .map(([source, _]) => sourceTitles[source].replace(' Data', ''));

        if (parsed.length > 0) {
            elements.parsedSummary.textContent = `Ready: ${parsed.join(', ')}`;
            elements.parsedSummary.classList.remove('hidden');
        } else {
            elements.parsedSummary.classList.add('hidden');
        }
    }

    function updateSubmitAllButton() {
        const hasAnyData = Object.values(parsedDataStore).some(d => d !== null);
        elements.submitAllBtn.disabled = !hasAnyData;
    }

    function displayParsedData(data, source) {
        const config = fieldConfig[source];
        if (!config) return;

        elements.dataDisplayTitle.textContent = `${data.source || sourceTitles[source]} - Parsed Data`;

        let html = '';
        config.forEach(field => {
            const value = data[field.key];
            const rowClass = field.class ? `data-row ${field.class}` : 'data-row';
            html += `
                <div class="${rowClass}">
                    <div class="data-label">${field.label}</div>
                    <div class="data-value">${formatCurrency(value)}</div>
                </div>
            `;
        });

        elements.dataColumns.innerHTML = html;
        elements.dataDisplay.classList.remove('hidden');
    }

    function hideDataDisplay() {
        elements.dataDisplay.classList.add('hidden');
        elements.dataColumns.innerHTML = '';
    }

    function populateMonthDropdown() {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let defaultMonth = currentMonth - 1;
        let defaultYear = currentYear;
        if (defaultMonth < 0) {
            defaultMonth = 11;
            defaultYear = currentYear - 1;
        }

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const options = [];

        let startMonth = defaultMonth;
        let startYear = defaultYear - 1;

        for (let i = 0; i < 14; i++) {
            let month = startMonth + i;
            let year = startYear;

            while (month > 11) {
                month -= 12;
                year++;
            }

            const value = `${monthNames[month]} ${year}`;
            const isDefault = (month === defaultMonth && year === defaultYear);
            options.push({ value, isDefault });
        }

        elements.monthSelect.innerHTML = options.map(opt =>
            `<option value="${opt.value}"${opt.isDefault ? ' selected' : ''}>${opt.value}</option>`
        ).join('');
    }

    // Event handlers
    function handleSourceClick(e) {
        const btn = e.target.closest('.source-btn');
        if (!btn) return;

        elements.sourceBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        currentSource = btn.dataset.source;
        elements.currentSourceTitle.textContent = sourceTitles[currentSource];

        elements.dataInput.value = '';
        hideStatus();

        if (parsedDataStore[currentSource]) {
            displayParsedData(parsedDataStore[currentSource], currentSource);
        } else {
            hideDataDisplay();
        }
    }

    async function handleParse() {
        const data = elements.dataInput.value.trim();

        if (!data) {
            showStatus('Please paste some data first.', 'error');
            return;
        }

        elements.parseBtn.disabled = true;
        elements.parseBtn.textContent = 'Parsing...';
        hideStatus();

        try {
            const response = await fetch('/api/parse', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ source: currentSource, data: data })
            });

            const result = await response.json();

            if (result.success) {
                parsedDataStore[currentSource] = result.data;
                updateSourceIndicators();
                showStatus(`${sourceTitles[currentSource]} parsed successfully!`, 'success');
                elements.dataInput.value = '';
                displayParsedData(result.data, currentSource);
            } else {
                showStatus(`Error: ${result.message}`, 'error');
                hideDataDisplay();
            }
        } catch (error) {
            showStatus(`Network Error: ${error.message}`, 'error');
        } finally {
            elements.parseBtn.disabled = false;
            elements.parseBtn.textContent = 'Parse Data';
        }
    }

    async function handleSubmitAll() {
        const hasAnyData = Object.values(parsedDataStore).some(d => d !== null);
        if (!hasAnyData) {
            showStatus('No data to submit. Parse at least one source first.', 'error');
            return;
        }

        elements.submitAllBtn.disabled = true;
        elements.submitAllBtn.textContent = 'Submitting...';
        hideStatus();

        try {
            const response = await fetch('/api/submit-all', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    month: elements.monthSelect.value,
                    data: parsedDataStore
                })
            });

            const result = await response.json();

            if (result.success) {
                showStatus(`All data submitted to ${elements.monthSelect.value} successfully!`, 'success');

                Object.keys(parsedDataStore).forEach(key => {
                    parsedDataStore[key] = null;
                });
                updateSourceIndicators();
                hideDataDisplay();
            } else {
                showStatus(`Error: ${result.message}`, 'error');
            }
        } catch (error) {
            showStatus(`Network Error: ${error.message}`, 'error');
        } finally {
            elements.submitAllBtn.disabled = false;
            elements.submitAllBtn.textContent = 'Submit All to Sheet';
            updateSubmitAllButton();
        }
    }

    // Feature lifecycle methods
    function init() {
        // Called once when feature is first loaded
        console.log('Tax Filing feature initialized');
    }

    function render(container) {
        // Render the feature template
        container.innerHTML = getTemplate();

        // Cache DOM references
        elements = {
            sourceBtns: container.querySelectorAll('.source-btn'),
            currentSourceTitle: container.querySelector('#tax-current-source-title'),
            dataInput: container.querySelector('#tax-data-input'),
            parseBtn: container.querySelector('#tax-parse-btn'),
            submitAllBtn: container.querySelector('#tax-submit-all-btn'),
            statusMessage: container.querySelector('#tax-status-message'),
            monthSelect: container.querySelector('#tax-month-select'),
            dataDisplay: container.querySelector('#tax-data-display'),
            dataDisplayTitle: container.querySelector('#tax-data-display-title'),
            dataColumns: container.querySelector('#tax-data-columns'),
            parsedSummary: container.querySelector('#tax-parsed-summary')
        };

        // Setup event listeners
        const sourceSelector = container.querySelector('.source-selector');
        sourceSelector.addEventListener('click', handleSourceClick);

        elements.parseBtn.addEventListener('click', handleParse);
        elements.submitAllBtn.addEventListener('click', handleSubmitAll);

        // Initialize UI
        populateMonthDropdown();
        updateSourceIndicators();

        // Restore state if switching back to this feature
        if (parsedDataStore[currentSource]) {
            displayParsedData(parsedDataStore[currentSource], currentSource);
        }
    }

    function destroy() {
        // Cleanup when switching away from this feature
        // Event listeners are automatically removed when container is cleared
        elements = {};
        console.log('Tax Filing feature destroyed');
    }

    // Register with FeatureRegistry
    if (typeof FeatureRegistry !== 'undefined') {
        FeatureRegistry.register({
            id: 'tax-filing',
            name: 'Tax Filing',
            init: init,
            render: render,
            destroy: destroy
        });
    }
})();
