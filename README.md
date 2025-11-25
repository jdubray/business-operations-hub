# Business Operations Hub

**An Extreme Customer Software Platform** for building simple business automations without complex coding or spreadsheet formulas.

## What is Extreme Customer Software?

Traditional software requires developers to build features. Spreadsheets are flexible but limited and hard to maintain. **Business Operations Hub bridges this gap** by letting you:

- **Generate custom features with AI** - describe what you need, get working code
- **Access blocked websites** - Electron-based webview bypasses iframe restrictions
- **Integrate with your tools** - Google Sheets, merchant portals, APIs
- **Build simple automations** - tasks that are too complex for spreadsheets, too simple for full software development

This is software that adapts to **your** business needs, not the other way around.

---

## Current Features

### 1. ✨ AI Feature Generator
Create new features by describing what you want in plain English. The AI generates fully functional modules that integrate seamlessly into the app.

**Examples:**
- Expense tracker with categories and summaries
- Invoice generator with automatic calculations
- Time tracking with billing
- Inventory management
- Custom data entry forms

**Requirements:** Anthropic API key

### 2. 📊 Tax Filing Assistant
Automate excise tax reporting by parsing data from multiple sources (POS systems, DoorDash, UberEats, Grubhub) and writing directly to Google Sheets.

**Features:**
- Parse revenue data from merchant portals
- Automatically calculate taxable amounts
- Submit to formatted Google Sheets
- Track multiple revenue sources

**Requirements:** Google Service Account with Sheets API access

---

## Installation

### Prerequisites
- Node.js (v18 or higher)
- Windows 10/11 (for Electron desktop app)

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/jdubray/business-operations-hub.git
   cd business-operations-hub
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**

   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add:
   ```
   # Server
   PORT=3000

   # Google Sheets (for Tax Filing feature)
   SPREADSHEET_ID=your_spreadsheet_id
   SERVICE_ACCOUNT_FILE=service-account.json

   # Anthropic Claude API (for Feature Generator)
   ANTHROPIC_API_KEY=sk-ant-your-api-key
   ```

4. **Google Sheets Setup (optional, for Tax Filing feature):**
   - Create a Google Service Account: https://console.cloud.google.com/
   - Enable Google Sheets API
   - Download credentials JSON
   - Rename to `service-account.json` and place in project root
   - Share your Google Sheet with the service account email

5. **Anthropic API Setup (optional, for Feature Generator):**
   - Sign up at https://console.anthropic.com/
   - Generate an API key
   - Add to `.env` file

---

## Running the App

### Desktop App (Recommended)
```bash
npm start
```

The Electron app will launch with:
- Full webview access to merchant portals (no iframe restrictions)
- Embedded web server for features
- Native desktop experience

### Web Mode (Browser)
```bash
npm run server
```

Then open http://localhost:3000 in your browser.

**Note:** Web mode has iframe restrictions - some merchant portals may not load.

---

## Using the Feature Generator

1. **Launch the app** and select **"✨ Feature Generator"** from the dropdown

2. **Describe your feature:**
   ```
   Create an expense tracker where I can log business expenses by
   category, date, and amount. Show a summary of expenses by category.
   ```

3. **Set feature details:**
   - Feature ID: `expense-tracker` (auto-generated)
   - Display Name: `Expense Tracker`

4. **Click "Generate Feature"** - AI creates the code (~10 seconds)

5. **Review and refine** if needed

6. **Click "Save & Load Feature"** - app reloads with new feature

See [FEATURE_GENERATOR.md](FEATURE_GENERATOR.md) for detailed instructions and examples.

---

## Using the Tax Filing Feature

1. **Select "Tax Filing"** from the feature dropdown

2. **Load merchant portal** in the left pane (e.g., DoorDash)

3. **Copy revenue data** from the portal

4. **Select source** (POS/DoorDash/UberEats/Grubhub)

5. **Paste data** and click "Parse Data"

6. **Click "Submit All to Sheet"** - writes to Google Sheets

The feature automatically:
- Parses different data formats
- Calculates taxable amounts
- Formats for tax reporting
- Maintains historical data

---

## Architecture

### Pluggable Feature System

Features are self-contained JavaScript modules that register themselves:

```javascript
FeatureRegistry.register({
  id: 'my-feature',
  name: 'My Feature',
  init: () => {},        // Called once on load
  render: (container) => {}, // Render UI
  destroy: () => {}      // Cleanup
});
```

### Adding Features

**Option 1: Use the AI Generator**
- Describe what you want
- AI generates the feature
- Save and use immediately

**Option 2: Manual Creation**
- Create `public/features/my-feature/my-feature.js`
- Follow the template in `utils/feature-template.js`
- Add script tag to `index.html`

---

## Project Structure

```
├── main.js                 # Electron main process
├── preload.js              # Electron preload script
├── server.js               # Express API server
├── public/
│   ├── index.html          # Main app shell
│   ├── app.js              # Core app logic
│   ├── style.css           # Global styles
│   └── features/
│       ├── feature-registry.js      # Feature system
│       ├── feature-generator/       # AI generator
│       ├── tax-filing/              # Tax filing feature
│       └── [your-features]/         # Generated features
├── utils/
│   ├── parsers.js          # Data parsers
│   └── feature-template.js # Feature template
└── .env                    # Configuration (not in git)
```

---

## Building for Distribution

```bash
# Build Windows installer
npm run build:win

# Output in dist/
```

---

## Use Cases

### Small Business Owners
- Track expenses across categories
- Generate invoices
- Manage inventory
- Time tracking with billing

### Restaurant Operators
- Aggregate delivery platform data
- Calculate tax obligations
- Track revenue by source
- Generate reports

### Freelancers
- Time tracking
- Invoice generation
- Expense tracking
- Project management

### Anyone Who Needs
- Simple automations that spreadsheets can't handle
- Custom data entry forms
- Integration between web services
- Desktop access to restricted web portals

---

## Technical Details

- **Framework**: Electron + Express + Vanilla JavaScript
- **AI**: Claude Sonnet 4.5 (via Anthropic API)
- **Storage**: localStorage (client-side), Google Sheets (server-side)
- **Architecture**: Modular feature registry
- **Platform**: Windows 10/11 (Linux/Mac with minor changes)

---

## API Costs

**Feature Generation:**
- ~$0.015 per feature generation
- Uses Claude Sonnet 4.5
- 4096 token limit per generation

**Google Sheets:**
- Free (within Google API quotas)

---

## Security Notes

- `.env` file contains API keys - **never commit to git**
- Service account JSON - **keep private**
- Generated features run in your app - **review before saving**
- Web mode has CORS restrictions - use desktop mode for full access

---

## Contributing

This is a personal project, but feel free to fork and adapt for your needs!

---

## License

MIT License - use it however you want!

---

## Questions or Issues?

See `FEATURE_GENERATOR.md` for detailed feature generation guide.

---

## Philosophy: Extreme Customer Software

Software should adapt to people, not force people to adapt to software. This platform embodies that principle by:

1. **Letting users define features** - not developers
2. **Using AI as a tool** - not as a replacement for understanding
3. **Keeping it simple** - complexity is the enemy
4. **Making integration easy** - work with existing tools
5. **Maintaining full control** - generated code is yours to edit

The goal: empower anyone to automate their business operations without becoming a programmer or Excel wizard.
