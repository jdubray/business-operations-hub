# Business Operations Hub - Architecture Proposal

## Overview

A multi-pane platform that allows running traditional applications (e.g., merchant portals) on the left pane while providing feature tools (e.g., tax filing) on the right pane.

---

## High-Level Concept

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Business Operations Hub                      │
├──────────────────────────────────────────────────────────────────────┤
│                                │  [Feature Selector Dropdown]        │
│                                │  ┌─────────────────────────────┐    │
│     EXTERNAL PORTAL VIEW       │  │  📋 Tax Filing              │   │
│     (iframe / webview)         │  │  📊 Sales Analytics         │   │
│                                │  │  📝 Expense Tracker         │   │
│  ┌─────────────────────────┐   │  │  🔄 Reconciliation          │   │
│  │                         │   │  └─────────────────────────────┘    │
│  │   DoorDash Merchant     │   ├─────────────────────────────────────┤
│  │   Portal                │   │                                     │
│  │   (or any URL)          │   │  [ACTIVE FEATURE PANEL]             │
│  │                         │   │                                     │
│  │                         │   │  Current: Tax Filing                │
│  │                         │   │  ┌─────────────────────────────┐    │
│  │                         │   │  │  Source: [POS] [DD] [UE]    │    │
│  │                         │   │  │  Month: [December 2024 ▼]   │    │
│  │                         │   │  │                             │    │
│  │                         │   │  │  [Paste Area]               │    │
│  │                         │   │  │                             │    │
│  └─────────────────────────┘   │  │  [Parse] [Submit]           │    │
│                                │  └─────────────────────────────┘    │
│  URL: [_______________________]│                                     │
│  [Bookmarks: DD | UE | GH |POS]│                                     │
└────────────────────────────────┴─────────────────────────────────────┘
```

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                        │
│  ┌─────────────────────┐  ┌─────────────────────────────────────┐   │
│  │  Portal Viewer      │  │  Feature Panel                      │   │
│  │  - URL input        │  │  - Feature selector                 │   │
│  │  - Bookmarks        │  │  - Dynamic feature loading          │   │
│  │  - iframe/webview   │  │  - Feature-specific UI              │   │
│  └─────────────────────┘  └─────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────┤
│                           APPLICATION LAYER                         │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Feature Registry                                           │    │
│  │  - Tax Filing Module                                        │    │
│  │  - Sales Analytics Module (future)                          │    │
│  │  - Expense Tracker Module (future)                          │    │
│  └─────────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Shared Services                                            │    │
│  │  - Clipboard Manager (copy/paste detection)                 │    │
│  │  - Data Parser Service                                      │    │
│  │  - Notification Service                                     │    │
│  │  - Local Storage Manager                                    │    │
│  └─────────────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────────┤
│                           BACKEND LAYER                             │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Express API Server                                         │    │
│  │  /api/tax-filing/*    - Tax filing endpoints                │    │
│  │  /api/analytics/*     - Analytics endpoints (future)        │    │
│  │  /api/bookmarks/*     - Portal bookmarks CRUD               │    │
│  └─────────────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────────┤
│                           INTEGRATION LAYER                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐       │
│  │ Google Sheets│  │ Local SQLite │  │ Future: QuickBooks   │       │
│  │ API          │  │ (bookmarks)  │  │ API, Bank APIs       │       │
│  └──────────────┘  └──────────────┘  └──────────────────────┘       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Proposed Directory Structure

```
business-ops-hub/
├── server/
│   ├── index.js                    # Main Express server
│   ├── routes/
│   │   ├── tax-filing.js           # Tax filing API routes
│   │   ├── bookmarks.js            # Portal bookmarks API
│   │   └── analytics.js            # Future: analytics routes
│   ├── services/
│   │   ├── sheets.js               # Google Sheets service
│   │   └── parsers/
│   │       ├── index.js            # Parser registry
│   │       ├── pos.js
│   │       ├── doordash.js
│   │       ├── ubereats.js
│   │       └── grubhub.js
│   └── config/
│       └── index.js                # Env configuration
│
├── public/
│   ├── index.html                  # Main shell (split-pane layout)
│   ├── css/
│   │   ├── main.css                # Global styles
│   │   ├── split-pane.css          # Resizable pane styles
│   │   └── features/
│   │       └── tax-filing.css      # Feature-specific styles
│   │
│   └── js/
│       ├── app.js                  # Main application controller
│       ├── core/
│       │   ├── feature-registry.js # Feature registration system
│       │   ├── portal-viewer.js    # Left pane controller
│       │   ├── feature-panel.js    # Right pane controller
│       │   └── split-pane.js       # Resizable divider logic
│       │
│       ├── services/
│       │   ├── clipboard.js        # Clipboard monitoring
│       │   ├── storage.js          # LocalStorage wrapper
│       │   └── api.js              # API client
│       │
│       └── features/
│           ├── tax-filing/
│           │   ├── index.js        # Feature entry point
│           │   ├── ui.js           # UI rendering
│           │   └── handlers.js     # Event handlers
│           │
│           └── _template/          # Template for new features
│               └── index.js
│
├── package.json
└── .env
```

---

## Key Components

### 1. Feature Registry Pattern

```javascript
// public/js/core/feature-registry.js
class FeatureRegistry {
  constructor() {
    this.features = new Map();
  }

  register(id, feature) {
    // feature = { name, icon, init(), render(), destroy() }
    this.features.set(id, feature);
  }

  get(id) {
    return this.features.get(id);
  }

  list() {
    return Array.from(this.features.entries()).map(([id, f]) => ({
      id,
      name: f.name,
      icon: f.icon
    }));
  }
}

// Usage: Each feature self-registers
// public/js/features/tax-filing/index.js
featureRegistry.register('tax-filing', {
  name: 'Excise Tax Filing',
  icon: '📋',
  init: () => { /* setup */ },
  render: (container) => { /* render UI into container */ },
  destroy: () => { /* cleanup */ }
});
```

### 2. Split-Pane Layout

```html
<!-- public/index.html -->
<div class="app-container">
  <header class="app-header">
    <h1>Business Operations Hub</h1>
  </header>

  <main class="split-pane">
    <!-- Left Pane: Portal Viewer -->
    <section class="pane pane-left" id="portal-pane">
      <div class="portal-controls">
        <input type="text" id="portal-url" placeholder="Enter URL...">
        <button id="portal-go">Go</button>
        <div class="bookmarks" id="bookmarks"></div>
      </div>
      <iframe id="portal-frame" sandbox="allow-same-origin allow-scripts allow-forms"></iframe>
    </section>

    <!-- Resizable Divider -->
    <div class="pane-divider" id="divider"></div>

    <!-- Right Pane: Feature Panel -->
    <section class="pane pane-right" id="feature-pane">
      <div class="feature-selector">
        <select id="feature-select"></select>
      </div>
      <div class="feature-content" id="feature-content">
        <!-- Dynamic feature UI loads here -->
      </div>
    </section>
  </main>
</div>
```

---

## iframe Limitations & Alternatives

**Problem**: Many sites (DoorDash, UberEats portals) block iframe embedding via `X-Frame-Options` or CSP headers.

### Solutions by Priority

| Option | Pros | Cons |
|--------|------|------|
| **A. Electron App** | Full control, no iframe restrictions, can use webview | Desktop-only, more complex |
| **B. Browser Extension** | Inject side panel into actual merchant portals | Browser-specific, needs approval |
| **C. Proxy Server** | Strip X-Frame-Options headers | Security concerns, may break site functionality |
| **D. Manual Copy/Paste** | Simple, works with current architecture | Less integrated experience |

**Recommendation**: Start with **Option D** (manual copy/paste with bookmarks for quick access), then consider **Option A** (Electron) for a more integrated experience.

---

## Electron Architecture (Recommended for Full Integration)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Electron Main Process                        │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  - Window management                                        │    │
│  │  - IPC communication                                        │    │
│  │  - Express server (embedded)                                │    │
│  └─────────────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────────┤
│                      Electron Renderer Process                      │
│  ┌────────────────────────┐  ┌──────────────────────────────┐       │
│  │  <webview> Tag         │  │  Feature Panel               │       │
│  │  - Full browser        │  │  (React/Vue/Vanilla)         │       │
│  │  - No X-Frame limits   │  │                              │       │
│  │  - JS injection OK     │  │  - Tax Filing                │       │
│  │                        │  │  - Analytics                 │       │
│  └────────────────────────┘  └──────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow for Copy/Paste Workflow

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Merchant Portal│     │  User Clipboard │     │  Feature Panel  │
│  (left pane)    │     │                 │     │  (right pane)   │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         │  1. User selects &    │                       │
         │     copies data       │                       │
         │──────────────────────>│                       │
         │                       │                       │
         │                       │  2. Paste into        │
         │                       │     feature textarea  │
         │                       │──────────────────────>│
         │                       │                       │
         │                       │                       │  3. Parse & display
         │                       │                       │─────────┐
         │                       │                       │         │
         │                       │                       │<────────┘
         │                       │                       │
         │                       │                       │  4. Submit to
         │                       │                       │     Google Sheets
         │                       │                       │─────────────────>
```

---

## Implementation Phases

| Phase | Description | Effort |
|-------|-------------|--------|
| **1. UI Refactor** | Split-pane layout with URL input + bookmarks on left, feature selector + tax filing on right | Low |
| **2. Feature System** | Abstract tax filing into pluggable feature module, create feature registry | Medium |
| **3. Portal Viewer** | Simple iframe viewer with bookmarks (acknowledging some sites won't load) | Low |
| **4. Electron Migration** | Convert to Electron for unrestricted webview access | High |
| **5. Additional Features** | Add analytics, expense tracking, reconciliation modules | Ongoing |

---

## Phase 1 Details: UI Refactor

### Goals
- Implement split-pane layout with resizable divider
- Left pane: URL input, bookmark buttons, iframe viewer
- Right pane: Feature dropdown selector, current tax filing form
- Maintain all existing tax filing functionality

### Deliverables
1. Refactored `index.html` with split-pane structure
2. New `split-pane.css` for layout styles
3. Updated `app.js` with portal viewer and feature panel logic
4. Bookmark management (localStorage-based)

---

## Future Considerations

### Additional Features to Consider
- **Sales Analytics**: Aggregate data across all platforms, visualize trends
- **Expense Tracker**: Log and categorize business expenses
- **Reconciliation Tool**: Compare platform reports with bank statements
- **Report Generator**: Export consolidated reports for accounting

### Technical Enhancements
- TypeScript migration for better maintainability
- React/Vue for complex UI components
- SQLite or IndexedDB for local data persistence
- OAuth integration for automatic data fetching (where APIs available)
