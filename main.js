const { app, BrowserWindow, session } = require('electron');
const path = require('path');

// Import the Express server (but don't start it yet)
const { startServer } = require('./server.js');

let mainWindow;

function createWindow() {
    // Create the browser window
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            webviewTag: true,  // Enable webview tag
            webSecurity: true
        },
        show: false,  // Don't show until ready
        backgroundColor: '#0f172a',
        titleBarStyle: 'default',
        autoHideMenuBar: true
    });

    // Load the app from the local server
    const PORT = process.env.PORT || 3000;
    mainWindow.loadURL(`http://localhost:${PORT}`);

    // Show window when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Open DevTools in development
    if (process.argv.includes('--dev')) {
        mainWindow.webContents.openDevTools();
    }

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Set up webview permissions
function setupWebviewPermissions() {
    // Allow webviews to request certain permissions
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        const allowedPermissions = ['clipboard-read', 'clipboard-write'];
        if (allowedPermissions.includes(permission)) {
            callback(true);
        } else {
            callback(false);
        }
    });

    // Handle webview attachment
    app.on('web-contents-created', (event, contents) => {
        // Handle new window requests from webviews (open in default browser)
        contents.setWindowOpenHandler(({ url }) => {
            // Allow navigation within the webview
            if (contents.getType() === 'webview') {
                return { action: 'allow' };
            }
            return { action: 'deny' };
        });

        // Security: Prevent navigation away from the app in main window
        contents.on('will-navigate', (event, navigationUrl) => {
            const parsedUrl = new URL(navigationUrl);
            // Only allow localhost navigation for main window
            if (contents.getType() !== 'webview' && parsedUrl.hostname !== 'localhost') {
                event.preventDefault();
            }
        });
    });
}

// App ready
app.whenReady().then(async () => {
    // Start the Express server first
    try {
        await startServer();
        console.log('Express server started successfully');
    } catch (error) {
        console.error('Failed to start server:', error);
        app.quit();
        return;
    }

    setupWebviewPermissions();
    createWindow();

    app.on('activate', () => {
        // On macOS, recreate window when dock icon is clicked
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Handle app quit
app.on('before-quit', () => {
    // Server cleanup happens automatically when process exits
});
