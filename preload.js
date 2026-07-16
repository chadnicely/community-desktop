// Minimal, safe bridge. The only page that uses this is our local offline.html;
// the remote web app doesn't need anything from the shell.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  retry: () => ipcRenderer.send('retry-load'),
  version: () => ipcRenderer.invoke('app-version'),
});
