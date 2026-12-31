const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sakinaPopup", {
  runAction: (action, payload) => ipcRenderer.invoke("tray-popup-action", { action, payload }),
  notifyStateChanged: () => ipcRenderer.invoke("tray-popup-state-changed"),
  sendQuranCommand: (cmd) => ipcRenderer.invoke("tray-popup-quran-command", cmd),
  resizeHeight: (height) => ipcRenderer.invoke("tray-popup-resize", height),
  onRefresh: (cb) => ipcRenderer.on("refresh-popup", (_e, status) => cb(status)),
  onLiveStatus: (cb) => ipcRenderer.on("live-status", (_e, status) => cb(status))
});
