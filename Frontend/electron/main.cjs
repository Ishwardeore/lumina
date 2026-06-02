const { app, BrowserWindow, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;
let backendStarted = false;
const isSmokeTest = process.argv.includes('--smoke-test') || process.env.LUMINA_SMOKE_TEST === '1';

const getBackendPath = () => {
    if (app.isPackaged) {
        return path.join(process.resourcesPath, 'backend');
    }

    return path.resolve(__dirname, '..', '..', '..', 'lumina-backend-master', 'lumina-backend-master');
};

const copyIfMissing = (source, destination) => {
    if (!fs.existsSync(source) || fs.existsSync(destination)) return;
    fs.copyFileSync(source, destination);
};

const prepareBackendEnvironment = (backendPath) => {
    const dataDir = path.join(app.getPath('userData'), 'backend-data');
    const uploadsDir = path.join(dataDir, 'uploads');
    const logsDir = path.join(dataDir, 'logs');
    const sqlitePath = path.join(dataDir, 'database.sqlite');

    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.mkdirSync(logsDir, { recursive: true });
    copyIfMissing(path.join(backendPath, 'database.sqlite'), sqlitePath);

    process.env.PORT = process.env.PORT || '5002';
    process.env.NODE_ENV = 'development';
    process.env.SQLITE_STORAGE = sqlitePath;
    process.env.UPLOADS_ROOT = uploadsDir;
    process.env.LOG_DIR = logsDir;
};

const startBackend = () => {
    if (backendStarted) return;

    const backendPath = getBackendPath();
    const serverPath = path.join(backendPath, 'server.js');

    if (!fs.existsSync(serverPath)) {
        throw new Error(`Backend server not found at ${serverPath}`);
    }

    prepareBackendEnvironment(backendPath);
    process.chdir(backendPath);
    require(serverPath);
    backendStarted = true;
};

const createWindow = async () => {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 1024,
        minHeight: 700,
        title: 'Lumina',
        backgroundColor: '#f8fafc',
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
        },
    });

    mainWindow.removeMenu();
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
};

app.whenReady().then(async () => {
    try {
        startBackend();
        if (isSmokeTest) {
            setTimeout(() => app.quit(), 1000);
            return;
        }
        await createWindow();
    } catch (error) {
        console.error(error);
        dialog.showErrorBox('Lumina failed to start', error instanceof Error ? error.message : String(error));
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
