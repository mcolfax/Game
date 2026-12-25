// The page's only way to reach the app (src/ui/native.ts, `Desktop`).
const { contextBridge, ipcRenderer } = require('electron');
const call = (name) => (...args) => ipcRenderer.invoke(`dttm:${name}`, ...args);

contextBridge.exposeInMainWorld('dttmDesktop', {
  isFullscreen: call('is-fullscreen'),
  setFullscreen: call('set-fullscreen'),
  quit: call('quit'),
  saveImage: call('save-image'),
  lastCleanExit: call('last-clean-exit'),
  steamStatus: call('steam-status'),
  unlock: call('unlock'),
});
