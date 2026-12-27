// MFPV Simulator: most mezi hrou a hlavním procesem (jen mezipaměť map)
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("mfpvNative", {
  cacheInfo: () => ipcRenderer.invoke("cache:info"),
  cacheClear: () => ipcRenderer.invoke("cache:clear"),
  cacheSet: o => ipcRenderer.invoke("cache:set", o)
});
