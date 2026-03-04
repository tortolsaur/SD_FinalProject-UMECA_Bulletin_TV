const { app, BrowserWindow, dialog } = require('electron');
const http = require('http');
const next = require('next');

let mainWindow;
let webServer;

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

  mainWindow.loadURL(url);
}

async function bootstrap() {
  try {
    process.env.NODE_ENV = 'production';
    const url = await startNextServer();
    createWindow(url);
  } catch (error) {
    dialog.showErrorBox('Startup Error', `Unable to launch UMECA Bulletin TV.\n\n${error.message}`);
    app.quit();
  }
}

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
