// Feature Template for AI Generation
// This template guides the structure of dynamically generated features

module.exports = `
/**
 * [FEATURE_NAME] Feature Module
 * [FEATURE_DESCRIPTION]
 */
(function() {
    // Feature state
    // Define your feature's state variables here

    // DOM element references (populated on render)
    let elements = {};

    // Configuration & Data Structures
    // Define any configuration objects, constants, or data structures

    // HTML Template
    function getTemplate() {
        return \\\`
            <div class="feature-module" id="feature-[FEATURE_ID]">
                <!-- Add your HTML structure here -->
                <h2>[FEATURE_NAME]</h2>
                <p>Feature content goes here...</p>
            </div>
        \\\`;
    }

    // Helper Functions
    // Add any helper functions your feature needs
    function formatCurrency(value) {
        if (typeof value !== 'number') return value || '-';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(value);
    }

    function showStatus(message, type) {
        // Implementation for showing status messages
    }

    function hideStatus() {
        // Implementation for hiding status messages
    }

    // Event Handlers
    // Define event handler functions here

    // Feature Lifecycle Methods
    function init() {
        // Called once when feature is first loaded
        console.log('[FEATURE_NAME] initialized');
    }

    function render(container) {
        // Render the feature template
        container.innerHTML = getTemplate();

        // Cache DOM references
        elements = {
            // Add references to your DOM elements
            // example: button: container.querySelector('#my-button')
        };

        // Setup event listeners
        // elements.button.addEventListener('click', handleClick);

        // Initialize UI state
    }

    function destroy() {
        // Cleanup when switching away from this feature
        elements = {};
        console.log('[FEATURE_NAME] destroyed');
    }

    // Register with FeatureRegistry
    if (typeof FeatureRegistry !== 'undefined') {
        FeatureRegistry.register({
            id: '[FEATURE_ID]',
            name: '[FEATURE_DISPLAY_NAME]',
            init: init,
            render: render,
            destroy: destroy
        });
    }
})();
`;
