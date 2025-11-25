# Excise Tax Filing Helper

## Setup

1.  **Install Dependencies**:
    Open your terminal in this directory and run:
    ```bash
    npm install
    ```

2.  **Google Sheets Setup**:
    *   Place your Google Service Account JSON file in this directory and name it `service-account.json`.
    *   Create a `.env` file (copy from `.env.example`) and add your `SPREADSHEET_ID`.

3.  **Start the Server**:
    ```bash
    npm start
    ```
    The app will be available at `http://localhost:3000`.

## Usage

1.  Open the app in your browser.
2.  Select the revenue source (POS, DoorDash, etc.).
3.  Paste the raw text data from your report.
4.  Click "Update Spreadsheet".
