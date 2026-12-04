const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('desktopInfo', {
  isElectron: true,
  platform: process.platform,
  portableDir: process.env.STUDIO_PORTABLE_DIR || process.env.PORTABLE_EXECUTABLE_DIR || '',
});
