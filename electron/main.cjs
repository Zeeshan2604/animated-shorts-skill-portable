const { app, BrowserWindow, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let serverProcess = null;
let mainWindow = null;

function resolvePortableRoot() {
  if (process.env.STUDIO_PORTABLE_DIR && fs.existsSync(process.env.STUDIO_PORTABLE_DIR)) {
    return path.resolve(process.env.STUDIO_PORTABLE_DIR);
  }
  if (process.env.PORTABLE_EXECUTABLE_DIR && fs.existsSync(process.env.PORTABLE_EXECUTABLE_DIR)) {
    return path.resolve(process.env.PORTABLE_EXECUTABLE_DIR);
  }
  if (app.isPackaged) {
    // When running from unpacked win-unpacked/ folder, keep data & tools right next to the .exe
    const exeDir = path.dirname(app.getPath('exe'));
    if (fs.existsSync(path.join(exeDir, 'studio'))) {
      return exeDir;
    }
    if (fs.existsSync(path.join(process.resourcesPath, 'studio'))) {
      return process.resourcesPath;
    }
    return exeDir;
  }
  return path.resolve(__dirname, '..');
}

function findAvailablePort(preferredPort = 3000) {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => {
      const fallback = net.createServer();
      fallback.unref();
      fallback.on('error', reject);
      fallback.listen(0, '127.0.0.1', () => {
        const addr = fallback.address();
        const port = typeof addr === 'object' && addr ? addr.port : 3000;
        fallback.close(() => resolve(port));
      });
    });
    srv.listen(preferredPort, '127.0.0.1', () => {
      srv.close(() => resolve(preferredPort));
    });
  });
}

function waitForHealth(port, timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve();
          return;
        }
        retry();
      });
      req.on('error', retry);
      req.setTimeout(1500, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Studio backend did not respond on port ${port} within ${timeoutMs}ms.`));
        return;
      }
      setTimeout(probe, 250);
    };
    probe();
  });
}

function startBackend(portableRoot, port) {
  const appRoot = app.isPackaged ? path.join(process.resourcesPath, 'app.asar.unpacked') : portableRoot;
  const serverRoot = fs.existsSync(path.join(portableRoot, 'server.ts'))
    ? portableRoot
    : fs.existsSync(path.join(process.resourcesPath, 'server.ts'))
      ? process.resourcesPath
      : appRoot;

  const tsxCliCandidates = [
    path.join(serverRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'),
    path.join(portableRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'),
    path.join(process.resourcesPath || '', 'app', 'node_modules', 'tsx', 'dist', 'cli.mjs'),
  ];
  const tsxCli = tsxCliCandidates.find((p) => p && fs.existsSync(p));
  const serverEntry = path.join(serverRoot, 'server.ts');

  if (!tsxCli || !fs.existsSync(serverEntry)) {
    throw new Error(`Missing portable server files (${serverEntry}).`);
  }

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
    NODE_ENV: 'production',
    PORT: String(port),
    STUDIO_PORTABLE_DIR: portableRoot,
  };

  // Run the Express backend inside Electron's embedded Node runtime (no system Node.js required)
  const child = spawn(process.execPath, [tsxCli, serverEntry, '--port', String(port), '--host', '127.0.0.1'], {
    cwd: serverRoot,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[studio] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[studio] ${chunk}`);
  });

  return child;
}

async function createMainWindow() {
  const portableRoot = resolvePortableRoot();
  const port = await findAvailablePort(Number(process.env.PORT || 3000));
  serverProcess = startBackend(portableRoot, port);
  await waitForHealth(port);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#0B0F17',
    title: 'AnimatedShorts Studio',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webgl: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(`http://127.0.0.1:${port}`)) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function stopBackend() {
  if (serverProcess && !serverProcess.killed) {
    try {
      serverProcess.kill();
    } catch {
      // ignore
    }
  }
  serverProcess = null;
}

app.whenReady().then(() => {
  void createMainWindow().catch((err) => {
    console.error('Failed to launch AnimatedShorts Studio:', err);
    stopBackend();
    app.quit();
  });
});

app.on('window-all-closed', () => {
  stopBackend();
  app.quit();
});

app.on('before-quit', () => {
  stopBackend();
});
