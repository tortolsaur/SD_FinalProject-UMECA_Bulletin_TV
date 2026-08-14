const { app, BrowserWindow, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

let mainWindow;
let webServer;

function ensureWindowsShellEnv() {
  if (process.platform !== 'win32') {
    return;
  }

  const candidates = [
    process.env.ComSpec,
    process.env.COMSPEC,
    process.env.windir ? path.join(process.env.windir, 'System32', 'cmd.exe') : undefined,
    process.env.SystemRoot ? path.join(process.env.SystemRoot, 'System32', 'cmd.exe') : undefined,
    'cmd.exe',
  ].filter(Boolean);

  const resolved = candidates.find((candidate) => {
    if (candidate.toLowerCase() === 'cmd.exe') {
      return true;
    }

    try {
      return fs.existsSync(candidate);
    } catch {
      return false;
    }
  });

  process.env.ComSpec = resolved || 'cmd.exe';
  process.env.COMSPEC = process.env.ComSpec;

  if (!process.env.SystemRoot && process.env.windir) {
    process.env.SystemRoot = process.env.windir;
  }
}

ensureWindowsShellEnv();

const next = require('next');

function getLogFilePath() {
  try {
    return path.join(app.getPath('userData'), 'main-process.log');
  } catch {
    return path.join(process.cwd(), 'main-process.log');
  }
}

function writeMainLog(label, error) {
  try {
    const timestamp = new Date().toISOString();
    const details = error && error.stack ? error.stack : String(error);
    fs.appendFileSync(getLogFilePath(), `[${timestamp}] ${label}\n${details}\n\n`, 'utf8');
  } catch {
    // no-op
  }
}

async function startNextServer() {
  const nextApp = next({
    dev: false,
    dir: app.getAppPath(),
  });

  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();

  webServer = http.createServer((req, res) => {
    handle(req, res);
  });

  await new Promise((resolve, reject) => {
    webServer.once('error', reject);
    webServer.listen(0, '127.0.0.1', () => resolve());
  });

  const address = webServer.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to start internal web server.');
  }

  return `http://127.0.0.1:${address.port}`;
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') {
      return;
    }

    if (input.key === 'F5') {
      event.preventDefault();
      mainWindow.webContents.executeJavaScript(
        "window.dispatchEvent(new CustomEvent('bulletin-soft-refresh'));",
        true
      ).catch((error) => {
        writeMainLog('F5_REFRESH_DISPATCH_ERROR', error);
      });
    }
  });

  mainWindow.loadURL(url);
}

async function bootstrap() {
  try {
    process.env.NODE_ENV = 'production';
    ensureWindowsShellEnv();
    const url = await startNextServer();
    createWindow(url);
  } catch (error) {
    writeMainLog('BOOTSTRAP_ERROR', error);
    dialog.showErrorBox('Startup Error', `Unable to launch UMECA Bulletin TV.\n\n${error.message}`);
    app.quit();
  }
}

process.on('uncaughtException', (error) => {
  writeMainLog('UNCAUGHT_EXCEPTION', error);
  dialog.showErrorBox('Runtime Error', `Unexpected error in main process.\n\n${error.message}`);
  app.quit();
});

process.on('unhandledRejection', (reason) => {
  writeMainLog('UNHANDLED_REJECTION', reason);
  const message = reason && reason.message ? reason.message : String(reason);
  dialog.showErrorBox('Runtime Error', `Unhandled promise rejection.\n\n${message}`);
  app.quit();
});

app.whenReady().then(bootstrap);

app.on('window-all-closed', async () => {
  if (webServer) {
    await new Promise((resolve) => webServer.close(resolve));
    webServer = undefined;
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});

