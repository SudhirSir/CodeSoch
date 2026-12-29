const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("codesochKiosk", {
  getStatus: () => ipcRenderer.invoke("kiosk:get-status"),
  closeBlocked: () => ipcRenderer.invoke("kiosk:close-blocked"),
  launchExam: (url) => ipcRenderer.invoke("kiosk:launch-exam", url),
  quit: () => ipcRenderer.invoke("kiosk:quit"),
  onSecurityAlert: (handler) => {
    ipcRenderer.on("security-alert", (_event, status) => handler(status));
  },
});
