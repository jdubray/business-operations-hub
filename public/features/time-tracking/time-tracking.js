/**
 * Time Tracking Feature Module
 * Calculates and displays hours worked by employees from pasted time records
 */
(function() {
    // Feature state
    let employeeData = {};
    let currentRecords = [];

    // DOM element references (populated on render)
    let elements = {};

    // Configuration & Data Structures
    const TIME_REGEX = /(\w+)\s*(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d+)\s+hr\s+(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\w+)\s*(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\w+)\s*(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d{1,2}-\w+-\d{4})\s+(\d{1,2}:\d{2}\s+[ap]m)\s+(\d+)\s+sec/g;

    // HTML Template
    function getTemplate() {
        return `
            <div class="feature-module" id="feature-time-tracking">
                <h2>Time Tracking</h2>
                <p>Paste employee time records below to calculate total hours worked.</p>
                
                <div class="form-section">
                    <label for="time-records-input">Time Records:</label>
                    <textarea 
                        id="time-records-input" 
                        rows="10" 
                        placeholder="Paste time records here... (e.g., Mangpaw23-Nov-2025 4:48 pm 23-Nov-2025 8:05 pm 3 hr 17 min 43 sec)"
                        style="width: 100%; font-family: monospace; padding: 10px; border: 1px solid #ccc; border-radius: 4px;"
                    ></textarea>
                </div>

                <div class="button-row">
                    <button id="parse-records-btn" class="primary">Calculate Hours</button>
                    <button id="clear-records-btn">Clear</button>
                </div>

                <div id="status-message" style="display: none; margin: 15px 0; padding: 10px; border-radius: 4px;"></div>

                <div id="results-section" style="margin-top: 30px; display: none;">
                    <h3>Employee Hours Summary</h3>
                    <table id="employee-hours-table" style="width: 100%; border-collapse: collapse; margin-top: 15px;">
                        <thead>
                            <tr style="background-color: #f5f5f5;">
                                <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Employee Name</th>
                                <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Total Sessions</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Total Hours</th>
                            </tr>
                        </thead>
                        <tbody id="employee-hours-body">
                        </tbody>
                    </table>
                    <div id="grand-total" style="margin-top: 20px; padding: 15px; background-color: #f9f9f9; border-radius: 4px; font-weight: bold;">
                        Total Hours (All Employees): <span id="grand-total-hours">0.00</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Helper Functions
    function showStatus(message, type) {
        if (!elements.statusMessage) return;
        
        elements.statusMessage.textContent = message;
        elements.statusMessage.style.display = 'block';
        
        // Set colors based on type
        if (type === 'error') {
            elements.statusMessage.style.backgroundColor = '#fee';
            elements.statusMessage.style.color = '#c33';
            elements.statusMessage.style.border = '1px solid #fcc';
        } else if (type === 'success') {
            elements.statusMessage.style.backgroundColor = '#efe';
            elements.statusMessage.style.color = '#363';
            elements.statusMessage.style.border = '1px solid #cfc';
        } else {
            elements.statusMessage.style.backgroundColor = '#eef';
            elements.statusMessage.style.color = '#336';
            elements.statusMessage.style.border = '1px solid #ccf';
        }
    }

    function hideStatus() {
        if (elements.statusMessage) {
            elements.statusMessage.style.display = 'none';
        }
    }

    function parseTimeRecords(text) {
        if (!text || text.trim() === '') {
            throw new Error('No time records provided');
        }

        const records = [];
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        
        let currentRecord = {};
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // Check if line starts with a name (contains letters followed by date)
            const nameMatch = line.match(/^([A-Za-z]+)/);
            
            if (nameMatch && line.match(/\d{1,2}-\w+-\d{4}/)) {
                // This is a new record
                if (currentRecord.name) {
                    records.push(currentRecord);
                }
                
                currentRecord = {
                    name: nameMatch[1],
                    fullLine: line
                };
                
                // Try to parse the duration from the same line
                const durationMatch = line.match(/(\d+)\s+hr\s+(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\d+)\s+sec/);
                
                if (durationMatch) {
                    currentRecord.duration = parseDuration(durationMatch[0]);
                }
            } else if (currentRecord.name && !currentRecord.duration) {
                // Check if this line contains the duration
                const durationMatch = line.match(/(\d+)\s+hr\s+(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\d+)\s+min(?:\s+(\d+)\s+sec)?|(\d+)\s+sec/);
                
                if (durationMatch) {
                    currentRecord.duration = parseDuration(durationMatch[0]);
                }
            }
        }
        
        // Add last record
        if (currentRecord.name) {
            records.push(currentRecord);
        }
        
        if (records.length === 0) {
            throw new Error('No valid time records found. Please check the format.');
        }
        
        return records;
    }

    function parseDuration(durationStr) {
        let hours = 0;
        let minutes = 0;
        let seconds = 0;
        
        const hrMatch = durationStr.match(/(\d+)\s+hr/);
        if (hrMatch) hours = parseInt(hrMatch[1]);
        
        const minMatch = durationStr.match(/(\d+)\s+min/);
        if (minMatch) minutes = parseInt(minMatch[1]);
        
        const secMatch = durationStr.match(/(\d+)\s+sec/);
        if (secMatch) seconds = parseInt(secMatch[1]);
        
        return hours + (minutes / 60) + (seconds / 3600);
    }

    function calculateEmployeeHours(records) {
        const employeeTotals = {};
        
        records.forEach(record => {
            if (!record.name || record.duration === undefined) return;
            
            if (!employeeTotals[record.name]) {
                employeeTotals[record.name] = {
                    totalHours: 0,
                    sessionCount: 0
                };
            }
            
            employeeTotals[record.name].totalHours += record.duration;
            employeeTotals[record.name].sessionCount += 1;
        });
        
        return employeeTotals;
    }

    function formatHours(hours) {
        return hours.toFixed(2);
    }

    function displayResults(employeeTotals) {
        if (!elements.employeeHoursBody || !elements.resultsSection) return;
        
        // Clear previous results
        elements.employeeHoursBody.innerHTML = '';
        
        let grandTotal = 0;
        
        // Sort employees by name
        const sortedEmployees = Object.keys(employeeTotals).sort();
        
        sortedEmployees.forEach(employeeName => {
            const data = employeeTotals[employeeName];
            grandTotal += data.totalHours;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td style="padding: 10px; border: 1px solid #ddd;">${employeeName}</td>
                <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${data.sessionCount}</td>
                <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">${formatHours(data.totalHours)}</td>
            `;
            elements.employeeHoursBody.appendChild(row);
        });
        
        // Update grand total
        if (elements.grandTotalHours) {
            elements.grandTotalHours.textContent = formatHours(grandTotal);
        }
        
        // Show results section
        elements.resultsSection.style.display = 'block';
    }

    // Event Handlers
    function handleParseRecords() {
        hideStatus();
        
        try {
            const inputText = elements.timeRecordsInput.value;
            
            if (!inputText.trim()) {
                showStatus('Please paste time records into the text area.', 'error');
                return;
            }
            
            // Parse the records
            currentRecords = parseTimeRecords(inputText);
            
            if (currentRecords.length === 0) {
                showStatus('No valid records found. Please check the format.', 'error');
                return;
            }
            
            // Calculate totals
            employeeData = calculateEmployeeHours(currentRecords);
            
            // Display results
            displayResults(employeeData);
            
            showStatus(`Successfully parsed ${currentRecords.length} time record(s) for ${Object.keys(employeeData).length} employee(s).`, 'success');
            
        } catch (error) {
            showStatus(`Error: ${error.message}`, 'error');
            console.error('Error parsing time records:', error);
        }
    }

    function handleClearRecords() {
        if (elements.timeRecordsInput) {
            elements.timeRecordsInput.value = '';
        }
        
        if (elements.resultsSection) {
            elements.resultsSection.style.display = 'none';
        }
        
        currentRecords = [];
        employeeData = {};
        
        hideStatus();
    }

    // Feature Lifecycle Methods
    function init() {
        console.log('Time Tracking initialized');
    }

    function render(container) {
        // Render the feature template
        container.innerHTML = getTemplate();

        // Cache DOM references
        elements = {
            timeRecordsInput: container.querySelector('#time-records-input'),
            parseRecordsBtn: container.querySelector('#parse-records-btn'),
            clearRecordsBtn: container.querySelector('#clear-records-btn'),
            statusMessage: container.querySelector('#status-message'),
            resultsSection: container.querySelector('#results-section'),
            employeeHoursBody: container.querySelector('#employee-hours-body'),
            grandTotalHours: container.querySelector('#grand-total-hours')
        };

        // Setup event listeners
        if (elements.parseRecordsBtn) {
            elements.parseRecordsBtn.addEventListener('click', handleParseRecords);
        }
        
        if (elements.clearRecordsBtn) {
            elements.clearRecordsBtn.addEventListener('click', handleClearRecords);
        }

        // Initialize UI state
        hideStatus();
    }

    function destroy() {
        // Cleanup when switching away from this feature
        elements = {};
        currentRecords = [];
        employeeData = {};
        console.log('Time Tracking destroyed');
    }

    // Register with FeatureRegistry
    if (typeof FeatureRegistry !== 'undefined') {
        FeatureRegistry.register({
            id: 'time-tracking',
            name: 'Time Tracking',
            init: init,
            render: render,
            destroy: destroy
        });
    }
})();