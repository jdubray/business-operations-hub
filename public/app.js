document.addEventListener('DOMContentLoaded', () => {
    // ============================================
    // DETECT ELECTRON VS BROWSER
    // ============================================
    const isElectron = window.electronAPI?.isElectron || false;

    // ============================================
    // PORTAL VIEWER
    // ============================================
    const portalUrlInput = document.getElementById('portal-url');
    const portalGoBtn = document.getElementById('portal-go');
    const portalOpenExternalBtn = document.getElementById('portal-open-external');
    const portalBackBtn = document.getElementById('portal-back');
    const portalForwardBtn = document.getElementById('portal-forward');
    const portalRefreshBtn = document.getElementById('portal-refresh');
    const portalWebview = document.getElementById('portal-webview');
    const portalFrame = document.getElementById('portal-frame');
    const portalPlaceholder = document.getElementById('portal-placeholder');
    const portalFallback = document.getElementById('portal-fallback');
    const portalLoading = document.getElementById('portal-loading');
    const fallbackOpenBtn = document.getElementById('fallback-open-btn');
    const bookmarksBar = document.getElementById('bookmarks-bar');
    const addBookmarkBtn = document.getElementById('add-bookmark-btn');
    const portalModeHint = document.getElementById('portal-mode-hint');

    // Bookmark Modal elements
    const bookmarkModal = document.getElementById('bookmark-modal');
    const bookmarkNameInput = document.getElementById('bookmark-name');
    const bookmarkUrlInput = document.getElementById('bookmark-url');
    const bookmarkCancelBtn = document.getElementById('bookmark-cancel');
    const bookmarkSaveBtn = document.getElementById('bookmark-save');

    let currentPortalUrl = '';

    // Update hint based on mode
    if (isElectron) {
        portalModeHint.textContent = 'Running in desktop mode - full portal access enabled.';
        portalModeHint.style.color = 'var(--success-color)';
    }

    // Default bookmarks
    const defaultBookmarks = [
        { name: 'DoorDash', url: 'https://merchant.doordash.com' },
        { name: 'UberEats', url: 'https://merchants.ubereats.com' },
        { name: 'Grubhub', url: 'https://restaurant.grubhub.com' }
    ];

    function loadBookmarks() {
        const saved = localStorage.getItem('portalBookmarks');
        if (saved) {
            return JSON.parse(saved);
        }
        localStorage.setItem('portalBookmarks', JSON.stringify(defaultBookmarks));
        return defaultBookmarks;
    }

    function saveBookmarks(bookmarks) {
        localStorage.setItem('portalBookmarks', JSON.stringify(bookmarks));
    }

    function renderBookmarks() {
        const bookmarks = loadBookmarks();
        bookmarksBar.innerHTML = '';

        bookmarks.forEach((bookmark, index) => {
            const btn = document.createElement('button');
            btn.className = 'bookmark-btn';
            btn.innerHTML = `
                <span class="bookmark-name">${bookmark.name}</span>
                <span class="delete-bookmark" data-index="${index}">&times;</span>
            `;

            btn.addEventListener('click', (e) => {
                if (e.target.classList.contains('delete-bookmark')) {
                    e.stopPropagation();
                    deleteBookmark(index);
                } else {
                    loadUrl(bookmark.url);
                }
            });

            bookmarksBar.appendChild(btn);
        });
    }

    function deleteBookmark(index) {
        const bookmarks = loadBookmarks();
        bookmarks.splice(index, 1);
        saveBookmarks(bookmarks);
        renderBookmarks();
    }

    function addBookmark(name, url) {
        const bookmarks = loadBookmarks();
        bookmarks.push({ name, url });
        saveBookmarks(bookmarks);
        renderBookmarks();
    }

    function showLoading() {
        portalPlaceholder.classList.add('hidden');
        portalFallback.classList.add('hidden');
        portalLoading.classList.remove('hidden');
    }

    function hideLoading() {
        portalLoading.classList.add('hidden');
    }

    function loadUrl(url) {
        if (!url) return;

        // Ensure URL has protocol
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        currentPortalUrl = url;
        portalUrlInput.value = url;

        // Hide placeholder and fallback, show loading
        portalPlaceholder.classList.add('hidden');
        portalFallback.classList.add('hidden');
        showLoading();

        if (isElectron) {
            // Use webview in Electron
            portalFrame.classList.add('hidden');
            portalWebview.classList.remove('hidden');
            portalWebview.src = url;
        } else {
            // Use iframe in browser
            portalWebview.classList.add('hidden');
            portalFrame.classList.remove('hidden');
            portalFrame.src = url;
        }
    }

    function openExternal(url) {
        if (url) {
            window.open(url, '_blank');
        }
    }

    function updateNavigationButtons() {
        if (isElectron && portalWebview.canGoBack) {
            portalBackBtn.disabled = !portalWebview.canGoBack();
            portalForwardBtn.disabled = !portalWebview.canGoForward();
        }
    }

    // Portal event listeners
    portalGoBtn.addEventListener('click', () => {
        loadUrl(portalUrlInput.value.trim());
    });

    portalUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loadUrl(portalUrlInput.value.trim());
        }
    });

    portalOpenExternalBtn.addEventListener('click', () => {
        openExternal(currentPortalUrl || portalUrlInput.value.trim());
    });

    fallbackOpenBtn.addEventListener('click', () => {
        openExternal(currentPortalUrl);
    });

    // Navigation buttons
    portalBackBtn.addEventListener('click', () => {
        if (isElectron && portalWebview.canGoBack && portalWebview.canGoBack()) {
            portalWebview.goBack();
        }
    });

    portalForwardBtn.addEventListener('click', () => {
        if (isElectron && portalWebview.canGoForward && portalWebview.canGoForward()) {
            portalWebview.goForward();
        }
    });

    portalRefreshBtn.addEventListener('click', () => {
        if (isElectron && !portalWebview.classList.contains('hidden')) {
            portalWebview.reload();
        } else if (!portalFrame.classList.contains('hidden')) {
            portalFrame.src = portalFrame.src;
        }
    });

    // Webview events (Electron only)
    if (isElectron) {
        portalWebview.addEventListener('did-start-loading', () => {
            showLoading();
        });

        portalWebview.addEventListener('did-stop-loading', () => {
            hideLoading();
            updateNavigationButtons();
        });

        portalWebview.addEventListener('did-navigate', (e) => {
            currentPortalUrl = e.url;
            portalUrlInput.value = e.url;
            updateNavigationButtons();
        });

        portalWebview.addEventListener('did-navigate-in-page', (e) => {
            if (e.isMainFrame) {
                currentPortalUrl = e.url;
                portalUrlInput.value = e.url;
                updateNavigationButtons();
            }
        });

        portalWebview.addEventListener('did-fail-load', (e) => {
            hideLoading();
            // Only show error for main frame failures
            if (e.isMainFrame && e.errorCode !== -3) { // -3 is cancelled
                console.error('Webview load failed:', e.errorDescription);
                portalWebview.classList.add('hidden');
                portalFallback.classList.remove('hidden');
            }
        });

        portalWebview.addEventListener('new-window', (e) => {
            // Open new windows in default browser
            openExternal(e.url);
        });

        portalWebview.addEventListener('page-title-updated', (e) => {
            // Could update window title if desired
        });
    }

    // Handle iframe load errors (browser fallback)
    portalFrame.addEventListener('load', () => {
        hideLoading();
        try {
            const doc = portalFrame.contentDocument || portalFrame.contentWindow.document;
            if (!doc || !doc.body || doc.body.innerHTML === '') {
                showFallback();
            }
        } catch (e) {
            // Cross-origin - this is fine, site loaded
        }
    });

    portalFrame.addEventListener('error', () => {
        hideLoading();
        showFallback();
    });

    function showFallback() {
        portalFrame.classList.add('hidden');
        portalWebview.classList.add('hidden');
        portalFallback.classList.remove('hidden');
    }

    // Bookmark modal
    addBookmarkBtn.addEventListener('click', () => {
        bookmarkNameInput.value = '';
        bookmarkUrlInput.value = currentPortalUrl || '';
        bookmarkModal.classList.remove('hidden');
        bookmarkNameInput.focus();
    });

    bookmarkCancelBtn.addEventListener('click', () => {
        bookmarkModal.classList.add('hidden');
    });

    bookmarkSaveBtn.addEventListener('click', () => {
        const name = bookmarkNameInput.value.trim();
        const url = bookmarkUrlInput.value.trim();

        if (name && url) {
            addBookmark(name, url);
            bookmarkModal.classList.add('hidden');
        }
    });

    // Close modal on outside click
    bookmarkModal.addEventListener('click', (e) => {
        if (e.target === bookmarkModal) {
            bookmarkModal.classList.add('hidden');
        }
    });

    // Initialize bookmarks
    renderBookmarks();

    // ============================================
    // SPLIT PANE RESIZER
    // ============================================
    const paneDivider = document.getElementById('pane-divider');
    const paneLeft = document.getElementById('portal-pane');
    const paneRight = document.getElementById('feature-pane');
    let isResizing = false;

    paneDivider.addEventListener('mousedown', (e) => {
        isResizing = true;
        paneDivider.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;

        const containerRect = document.querySelector('.split-pane-container').getBoundingClientRect();
        const leftWidth = e.clientX - containerRect.left;
        const rightWidth = containerRect.right - e.clientX - 6;

        if (leftWidth >= 300 && rightWidth >= 350) {
            paneLeft.style.flex = 'none';
            paneLeft.style.width = leftWidth + 'px';
            paneRight.style.flex = 'none';
            paneRight.style.width = rightWidth + 'px';
            paneRight.style.maxWidth = 'none';
        }
    });

    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            paneDivider.classList.remove('dragging');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
    });

    // ============================================
    // FEATURE REGISTRY INITIALIZATION
    // ============================================
    FeatureRegistry.init('feature-content', 'feature-select', 'tax-filing');

    // Log mode
    console.log(`Running in ${isElectron ? 'Electron (desktop)' : 'Browser'} mode`);
});
