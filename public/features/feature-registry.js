/**
 * Feature Registry
 * Manages pluggable feature modules for the Business Operations Hub
 */
const FeatureRegistry = (function() {
    const features = new Map();
    let currentFeature = null;
    let featureContainer = null;
    let featureSelect = null;

    /**
     * Register a feature module
     * @param {Object} config Feature configuration
     * @param {string} config.id Unique feature identifier
     * @param {string} config.name Display name for dropdown
     * @param {Function} config.init Called once when feature is first loaded
     * @param {Function} config.render Called to render feature into container
     * @param {Function} config.destroy Called when switching away from feature
     */
    function registerFeature(config) {
        if (!config.id || !config.name) {
            console.error('Feature must have id and name');
            return;
        }

        features.set(config.id, {
            id: config.id,
            name: config.name,
            init: config.init || (() => {}),
            render: config.render || (() => {}),
            destroy: config.destroy || (() => {}),
            initialized: false
        });

        // Update dropdown if already initialized
        if (featureSelect) {
            updateDropdown();
        }

        console.log(`Feature registered: ${config.name} (${config.id})`);
    }

    /**
     * Initialize the feature registry
     * @param {string} containerId ID of the feature content container
     * @param {string} selectId ID of the feature select dropdown
     * @param {string} defaultFeatureId ID of the default feature to load
     */
    function init(containerId, selectId, defaultFeatureId) {
        featureContainer = document.getElementById(containerId);
        featureSelect = document.getElementById(selectId);

        if (!featureContainer || !featureSelect) {
            console.error('Feature container or select not found');
            return;
        }

        // Update dropdown with registered features
        updateDropdown();

        // Listen for feature changes
        featureSelect.addEventListener('change', () => {
            const selectedId = featureSelect.value;
            loadFeature(selectedId);
        });

        // Load default feature
        if (defaultFeatureId && features.has(defaultFeatureId)) {
            featureSelect.value = defaultFeatureId;
            loadFeature(defaultFeatureId);
        } else if (features.size > 0) {
            const firstFeature = features.keys().next().value;
            featureSelect.value = firstFeature;
            loadFeature(firstFeature);
        }
    }

    /**
     * Update the feature dropdown with registered features
     */
    function updateDropdown() {
        if (!featureSelect) return;

        const currentValue = featureSelect.value;
        featureSelect.innerHTML = '';

        features.forEach((feature) => {
            const option = document.createElement('option');
            option.value = feature.id;
            option.textContent = feature.name;
            featureSelect.appendChild(option);
        });

        // Restore selection if still valid
        if (features.has(currentValue)) {
            featureSelect.value = currentValue;
        }
    }

    /**
     * Load and render a feature
     * @param {string} featureId ID of the feature to load
     */
    function loadFeature(featureId) {
        const feature = features.get(featureId);
        if (!feature) {
            console.error(`Feature not found: ${featureId}`);
            return;
        }

        // Destroy current feature if exists
        if (currentFeature) {
            try {
                currentFeature.destroy();
            } catch (e) {
                console.error(`Error destroying feature ${currentFeature.id}:`, e);
            }
        }

        // Clear container
        featureContainer.innerHTML = '';

        // Initialize feature if not yet initialized
        if (!feature.initialized) {
            try {
                feature.init();
                feature.initialized = true;
            } catch (e) {
                console.error(`Error initializing feature ${featureId}:`, e);
            }
        }

        // Render feature
        try {
            feature.render(featureContainer);
        } catch (e) {
            console.error(`Error rendering feature ${featureId}:`, e);
            featureContainer.innerHTML = `<div class="feature-error">Error loading feature: ${e.message}</div>`;
        }

        currentFeature = feature;
        console.log(`Feature loaded: ${feature.name}`);
    }

    /**
     * Get a registered feature by ID
     * @param {string} featureId Feature ID
     * @returns {Object|undefined} Feature config or undefined
     */
    function getFeature(featureId) {
        return features.get(featureId);
    }

    /**
     * Get all registered features
     * @returns {Map} Map of all features
     */
    function getAllFeatures() {
        return features;
    }

    /**
     * Get the currently active feature
     * @returns {Object|null} Current feature or null
     */
    function getCurrentFeature() {
        return currentFeature;
    }

    // Public API
    return {
        register: registerFeature,
        init: init,
        load: loadFeature,
        get: getFeature,
        getAll: getAllFeatures,
        getCurrent: getCurrentFeature
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FeatureRegistry;
}
