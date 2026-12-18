// Gives the app page a working prompt() box (used for "Reason for rejection" and user categories).
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('callDeskDesktop', {
  prompt: (message, defaultValue) => ipcRenderer.sendSync('calldesk:prompt', String(message ?? ''), String(defaultValue ?? '')),
});

webFrame.executeJavaScript(
  "window.prompt = (m, d) => window.callDeskDesktop.prompt(m === undefined ? '' : m, d === undefined ? '' : d);"
);
