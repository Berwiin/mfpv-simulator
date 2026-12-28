// MFPV Simulator: most mezi hrou a hlavním procesem (mezipaměť map a aktualizace)
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("mfpvNative", {
  cacheInfo: () => ipcRenderer.invoke("cache:info"),
  cacheClear: () => ipcRenderer.invoke("cache:clear"),
  cacheSet: o => ipcRenderer.invoke("cache:set", o),
  version: () => ipcRenderer.invoke("app:version"),
  updCheck: () => ipcRenderer.invoke("upd:check"),
  updInstall: () => ipcRenderer.invoke("upd:install"),
  updOpen: () => ipcRenderer.invoke("upd:open"),
  onUpdProgress: cb => { ipcRenderer.removeAllListeners("upd:progress"); ipcRenderer.on("upd:progress", (e, d) => cb(d)); }
});
