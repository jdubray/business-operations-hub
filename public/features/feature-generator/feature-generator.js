/**
 * Feature Generator Module
 * Generates new features dynamically using Claude API
 */
(function() {
    // Feature state
    let currentFeatureCode = null;
    let currentFeatureId = null;
    let generationHistory = [];

    // DOM element references
    let elements = {};

    // HTML Template
    function getTemplate() {
        return `
            <div class="feature-module" id="feature-generator">
                <div class="generator-header">
                    <h2>AI Feature Generator</h2>
                    <p class="generator-description">Describe a feature and AI will generate it for you.</p>
                </div>

                <div class="generator-form">
                    <div class="form-section">
                        <label for="feature-description">Feature Description</label>
                        <textarea
                            id="feature-description"
                            placeholder="Example: Create an expense tracker where I can log business expenses by category, date, and amount. Show a summary of expenses by category."
                            rows="4"
                        ></textarea>
                    </div>

                    <div class="form-row">
                        <div class="form-field">
                            <label for="feature-id-input">Feature ID</label>
                            <input
                                type="text"
                                id="feature-id-input"
                                placeholder="expense-tracker"
                                pattern="[a-z0-9-]+"
                            >
                            <small>Lowercase letters, numbers, and hyphens only</small>
                        </div>
                        <div class="form-field">
                            <label for="feature-name-input">Display Name</label>
                            <input
                                type="text"
                                id="feature-name-input"
                                placeholder="Expense Tracker"
                            >
                        </div>
                    </div>

                    <div class="button-row">
                        <button id="generate-feature-btn" class="primary-btn">
                            <span class="btn-icon">✨</span> Generate Feature
                        </button>
                        <button id="refine-feature-btn" class="secondary-btn" disabled>
                            <span class="btn-icon">🔄</span> Refine
                        </button>
                    </div>
                </div>

                <div id="generation-status" class="hidden"></div>

                <!-- Development Panel (shown when code is generated) -->
                <div id="dev-panel" class="dev-panel hidden">
                    <div class="dev-panel-header">
                        <h3>Generated Feature Code</h3>
                        <div class="dev-actions">
                            <button id="copy-code-btn" class="icon-btn" title="Copy code">📋</button>
                            <button id="download-code-btn" class="icon-btn" title="Download">💾</button>
                            <button id="toggle-preview-btn" class="icon-btn" title="Toggle preview">👁️</button>
                        </div>
                    </div>

                    <div id="code-preview" class="code-preview">
                        <pre><code id="generated-code"></code></pre>
                    </div>

                    <div class="dev-panel-footer">
                        <button id="save-load-feature-btn" class="success-btn" disabled>
                            <span class="btn-icon">💾</span> Save & Load Feature
                        </button>
                        <p class="dev-hint">Review the generated code, then save and load it to make it available.</p>
                    </div>
                </div>

                <!-- History Panel -->
                <div id="history-panel" class="history-panel hidden">
                    <h3>Generation History</h3>
                    <div id="history-list" class="history-list">
                        <!-- History items populated here -->
                    </div>
                </div>
            </div>
        `;
    }

    // Helper functions
    function showStatus(message, type) {
        elements.statusMessage.textContent = message;
        elements.statusMessage.className = type;
        elements.statusMessage.classList.remove('hidden');
    }

    function hideStatus() {
        elements.statusMessage.classList.add('hidden');
    }

    function generateFeatureId(name) {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    function validateInputs() {
        const description = elements.featureDescription.value.trim();
        const featureId = elements.featureIdInput.value.trim();
        const featureName = elements.featureNameInput.value.trim();

        if (!description) {
            showStatus('Please provide a feature description', 'error');
            return false;
        }

        if (!featureId || !/^[a-z0-9-]+$/.test(featureId)) {
            showStatus('Invalid feature ID. Use lowercase letters, numbers, and hyphens only.', 'error');
            return false;
        }

        if (!featureName) {
            showStatus('Please provide a display name', 'error');
            return false;
        }

        return { description, featureId, featureName };
    }

    function addToHistory(item) {
        generationHistory.unshift(item);
        if (generationHistory.length > 10) {
            generationHistory.pop();
        }
        renderHistory();
    }

    function renderHistory() {
        if (generationHistory.length === 0) {
            elements.historyPanel.classList.add('hidden');
            return;
        }

        elements.historyPanel.classList.remove('hidden');
        elements.historyList.innerHTML = generationHistory.map((item, index) => `
            <div class="history-item" data-index="${index}">
                <div class="history-header">
                    <strong>${item.featureName}</strong>
                    <span class="history-date">${new Date(item.timestamp).toLocaleString()}</span>
                </div>
                <p class="history-description">${item.description.substring(0, 100)}...</p>
                <button class="load-history-btn" data-index="${index}">Load</button>
            </div>
        `).join('');

        // Add event listeners to load buttons
        elements.historyList.querySelectorAll('.load-history-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                loadHistoryItem(index);
            });
        });
    }

    function loadHistoryItem(index) {
        const item = generationHistory[index];
        if (!item) return;

        elements.featureDescription.value = item.description;
        elements.featureIdInput.value = item.featureId;
        elements.featureNameInput.value = item.featureName;

        if (item.code) {
            displayGeneratedCode(item.code, item.featureId);
        }
    }

    function displayGeneratedCode(code, featureId) {
        currentFeatureCode = code;
        currentFeatureId = featureId;

        elements.generatedCode.textContent = code;
        elements.devPanel.classList.remove('hidden');
        elements.refineBtn.disabled = false;
        elements.saveLoadBtn.disabled = false;
    }

    // Event handlers
    async function handleGenerate() {
        const inputs = validateInputs();
        if (!inputs) return;

        const { description, featureId, featureName } = inputs;

        elements.generateBtn.disabled = true;
        elements.generateBtn.innerHTML = '<span class="btn-spinner"></span> Generating...';
        hideStatus();

        try {
            const response = await fetch('/api/generate-feature', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description,
                    featureId,
                    featureName,
                    refinement: false
                })
            });

            const result = await response.json();

            if (result.success) {
                displayGeneratedCode(result.code, featureId);
                showStatus('Feature generated successfully! Review the code below.', 'success');

                addToHistory({
                    description,
                    featureId,
                    featureName,
                    code: result.code,
                    timestamp: Date.now()
                });
            } else {
                showStatus(`Error: ${result.message}`, 'error');
            }
        } catch (error) {
            showStatus(`Network Error: ${error.message}`, 'error');
        } finally {
            elements.generateBtn.disabled = false;
            elements.generateBtn.innerHTML = '<span class="btn-icon">✨</span> Generate Feature';
        }
    }

    async function handleRefine() {
        const inputs = validateInputs();
        if (!inputs) return;

        const { description, featureId, featureName } = inputs;

        if (!currentFeatureCode) {
            showStatus('No feature to refine. Generate a feature first.', 'error');
            return;
        }

        elements.refineBtn.disabled = true;
        elements.refineBtn.innerHTML = '<span class="btn-spinner"></span> Refining...';
        hideStatus();

        try {
            const response = await fetch('/api/generate-feature', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description,
                    featureId,
                    featureName,
                    refinement: true,
                    previousCode: currentFeatureCode
                })
            });

            const result = await response.json();

            if (result.success) {
                displayGeneratedCode(result.code, featureId);
                showStatus('Feature refined successfully!', 'success');

                addToHistory({
                    description,
                    featureId,
                    featureName,
                    code: result.code,
                    timestamp: Date.now()
                });
            } else {
                showStatus(`Error: ${result.message}`, 'error');
            }
        } catch (error) {
            showStatus(`Network Error: ${error.message}`, 'error');
        } finally {
            elements.refineBtn.disabled = false;
            elements.refineBtn.innerHTML = '<span class="btn-icon">🔄</span> Refine';
        }
    }

    async function handleSaveAndLoad() {
        if (!currentFeatureCode || !currentFeatureId) {
            showStatus('No feature to save', 'error');
            return;
        }

        elements.saveLoadBtn.disabled = true;
        elements.saveLoadBtn.innerHTML = '<span class="btn-spinner"></span> Saving...';
        hideStatus();

        try {
            const response = await fetch('/api/save-feature', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    featureId: currentFeatureId,
                    code: currentFeatureCode
                })
            });

            const result = await response.json();

            if (result.success) {
                showStatus('Feature saved! Reload the app to see it in the dropdown.', 'success');

                // Could trigger a reload or dynamic script loading here
                setTimeout(() => {
                    showStatus('Reloading app...', 'success');
                    setTimeout(() => window.location.reload(), 1000);
                }, 1500);
            } else {
                showStatus(`Error: ${result.message}`, 'error');
            }
        } catch (error) {
            showStatus(`Network Error: ${error.message}`, 'error');
        } finally {
            elements.saveLoadBtn.disabled = false;
            elements.saveLoadBtn.innerHTML = '<span class="btn-icon">💾</span> Save & Load Feature';
        }
    }

    function handleCopyCode() {
        if (!currentFeatureCode) return;

        navigator.clipboard.writeText(currentFeatureCode).then(() => {
            const originalText = elements.copyCodeBtn.innerHTML;
            elements.copyCodeBtn.innerHTML = '✅';
            setTimeout(() => {
                elements.copyCodeBtn.innerHTML = originalText;
            }, 2000);
        });
    }

    function handleDownloadCode() {
        if (!currentFeatureCode || !currentFeatureId) return;

        const blob = new Blob([currentFeatureCode], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${currentFeatureId}.js`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function handleTogglePreview() {
        elements.codePreview.classList.toggle('collapsed');
    }

    // Auto-populate feature ID when name changes
    function handleNameChange() {
        const name = elements.featureNameInput.value.trim();
        if (name && !elements.featureIdInput.value) {
            elements.featureIdInput.value = generateFeatureId(name);
        }
    }

    // Feature lifecycle methods
    function init() {
        console.log('Feature Generator initialized');
    }

    function render(container) {
        container.innerHTML = getTemplate();

        // Cache DOM references
        elements = {
            featureDescription: container.querySelector('#feature-description'),
            featureIdInput: container.querySelector('#feature-id-input'),
            featureNameInput: container.querySelector('#feature-name-input'),
            generateBtn: container.querySelector('#generate-feature-btn'),
            refineBtn: container.querySelector('#refine-feature-btn'),
            saveLoadBtn: container.querySelector('#save-load-feature-btn'),
            statusMessage: container.querySelector('#generation-status'),
            devPanel: container.querySelector('#dev-panel'),
            generatedCode: container.querySelector('#generated-code'),
            codePreview: container.querySelector('#code-preview'),
            copyCodeBtn: container.querySelector('#copy-code-btn'),
            downloadCodeBtn: container.querySelector('#download-code-btn'),
            togglePreviewBtn: container.querySelector('#toggle-preview-btn'),
            historyPanel: container.querySelector('#history-panel'),
            historyList: container.querySelector('#history-list')
        };

        // Setup event listeners
        elements.generateBtn.addEventListener('click', handleGenerate);
        elements.refineBtn.addEventListener('click', handleRefine);
        elements.saveLoadBtn.addEventListener('click', handleSaveAndLoad);
        elements.copyCodeBtn.addEventListener('click', handleCopyCode);
        elements.downloadCodeBtn.addEventListener('click', handleDownloadCode);
        elements.togglePreviewBtn.addEventListener('click', handleTogglePreview);
        elements.featureNameInput.addEventListener('input', handleNameChange);

        // Initialize history
        renderHistory();
    }

    function destroy() {
        elements = {};
        console.log('Feature Generator destroyed');
    }

    // Register with FeatureRegistry
    if (typeof FeatureRegistry !== 'undefined') {
        FeatureRegistry.register({
            id: 'feature-generator',
            name: '✨ Feature Generator',
            init: init,
            render: render,
            destroy: destroy
        });
    }
})();
