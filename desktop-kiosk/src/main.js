const path = require("path");
const crypto = require("crypto");
const {
  app,
  BrowserWindow,
  desktopCapturer,
  dialog,
  globalShortcut,
  ipcMain,
  screen,
  session,
} = require("electron");
const {
  scanBlockedProcesses,
  killBlockedApps,
  detectVirtualMachineGuest,
} = require("./blocked-processes");

const DEFAULT_EXAM_URL =
  process.env.CODESOCH_URL || "http://localhost:3000/student/academic";

let mainWindow = null;
let monitorTimer = null;
let inExamMode = false;
let allowedOrigin = new URL(DEFAULT_EXAM_URL).origin;
let isQuitting = false;
let cachedVm = undefined;

async function getSecurityStatus() {
  const blockedApps = await scanBlockedProcesses();
  if (cachedVm === undefined) {
    cachedVm = await detectVirtualMachineGuest();
  }
  const displayCount = screen.getAllDisplays().length;
  return {
    platform: process.platform,
    displayCount,
    singleMonitorOk: displayCount === 1,
    vmDetected: cachedVm,
    blockedApps,
    clean: blockedApps.length === 0 && displayCount === 1 && !cachedVm,
    defaultUrl: DEFAULT_EXAM_URL,
  };
}

function registerBlockedShortcuts() {
  const combos = [
    "CommandOrControl+Shift+I",
    "CommandOrControl+Shift+J",
    "CommandOrControl+Shift+C",
    "CommandOrControl+U",
    "CommandOrControl+P",
    "CommandOrControl+S",
    "CommandOrControl+Tab",
    "F12",
    "PrintScreen",
  ];
  for (const combo of combos) {
    try {
      globalShortcut.register(combo, () => {
        // Swallowed during locked exam session
      });
    } catch {
      // OS-reserved shortcut
    }
  }

  // Proctor / Admin safe exit combo
  globalShortcut.register("CommandOrControl+Shift+Q", async () => {
    if (!mainWindow) return;
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: "question",
      buttons: ["Stay in Exam", "Exit Secure Browser"],
      defaultId: 0,
      cancelId: 0,
      title: "Exit CodeSoch Secure Browser",
      message: "Are you sure you want to close the locked exam browser?",
    });
    if (response === 1) {
      isQuitting = true;
      app.quit();
    }
  });
}

function enforcePauseWithAlert(status) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  inExamMode = false;
  mainWindow.loadFile(path.join(__dirname, "gate.html"));
  mainWindow.webContents.once("did-finish-load", () => {
    mainWindow.webContents.send("security-alert", status);
  });
}

function startContinuousMonitor() {
  if (monitorTimer) clearInterval(monitorTimer);
  monitorTimer = setInterval(async () => {
    if (!inExamMode || !mainWindow || mainWindow.isDestroyed()) return;
    const status = await getSecurityStatus();
    if (!status.clean) {
      enforcePauseWithAlert(status);
    }
  }, 2500);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    kiosk: true,
    fullscreen: true,
    alwaysOnTop: true,
    frame: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: false,
    },
  });

  // Strongest top-most window level (stays above taskbar & Start menu)
  mainWindow.setAlwaysOnTop(true, "screen-saver");

  // OS-level capture protection: Zoom, AnyDesk, OBS, Snipping Tool & PrintScreen see a BLACK screen!
  mainWindow.setContentProtection(true);

  // Auto-grant ENTIRE primary screen for getDisplayMedia() inside Electron
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ["screen"],
        thumbnailSize: { width: 1, height: 1 },
      });
      if (sources.length > 0) callback({ video: sources[0] });
      else callback({});
    } catch {
      callback({});
    }
  });

  // Auto-allow camera, mic, display-capture & fullscreen for exam origin
  session.defaultSession.setPermissionRequestHandler(
    (webContents, permission, callback) => {
      try {
        const reqOrigin = new URL(webContents.getURL()).origin;
        if (
          reqOrigin === allowedOrigin &&
          (permission === "media" ||
            permission === "display-capture" ||
            permission === "fullscreen")
        ) {
          return callback(true);
        }
      } catch {
        // ignore
      }
      callback(false);
    }
  );

const KIOSK_SHARED_SECRET =
  process.env.KIOSK_HMAC_SECRET || "codesoch-kiosk-hmac-v1-sudhir-tutorials-2026";

  // Attach signed rolling HMAC kiosk token to CodeSoch server requests
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ["http://*/*", "https://*/*"] },
    (details, callback) => {
      try {
        const reqOrigin = new URL(details.url).origin;
        if (reqOrigin === allowedOrigin) {
          const ts = String(Date.now());
          const sig = crypto
            .createHmac("sha256", KIOSK_SHARED_SECRET)
            .update(`${ts}:codesoch-kiosk-v1`)
            .digest("hex");
          details.requestHeaders["X-CodeSoch-Kiosk-Ts"] = ts;
          details.requestHeaders["X-CodeSoch-Kiosk-Sig"] = sig;
          details.requestHeaders["X-CodeSoch-Kiosk-Version"] = app.getVersion();
        }
      } catch {
        // ignore
      }
      callback({ requestHeaders: details.requestHeaders });
    }
  );

  // Block popups & external sites
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("file://")) return;
    try {
      if (new URL(url).origin !== allowedOrigin) event.preventDefault();
    } catch {
      event.preventDefault();
    }
  });

  // Bounce focus back if user tries Alt+Tab during locked exam
  mainWindow.on("blur", () => {
    if (inExamMode && mainWindow && !mainWindow.isDestroyed() && !isQuitting) {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed() && inExamMode) {
          mainWindow.setAlwaysOnTop(true, "screen-saver");
          mainWindow.focus();
        }
      }, 150);
    }
  });

  mainWindow.on("close", (e) => {
    if (!isQuitting && inExamMode) e.preventDefault();
  });

  mainWindow.loadFile(path.join(__dirname, "gate.html"));

  screen.on("display-added", async () => {
    if (inExamMode) {
      const status = await getSecurityStatus();
      enforcePauseWithAlert(status);
    }
  });

  registerBlockedShortcuts();
  startContinuousMonitor();
}

ipcMain.handle("kiosk:get-status", async () => getSecurityStatus());

ipcMain.handle("kiosk:close-blocked", async () => {
  const before = await scanBlockedProcesses();
  await killBlockedApps(before);
  return getSecurityStatus();
});

ipcMain.handle("kiosk:launch-exam", async (_event, targetUrl) => {
  const status = await getSecurityStatus();
  if (!status.clean) {
    return {
      ok: false,
      error:
        "All blocked apps, browsers, VMs, and extra monitors must be closed before launching the exam.",
      status,
    };
  }
  try {
    const parsed = new URL(targetUrl || DEFAULT_EXAM_URL);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: "Invalid exam server URL." };
    }
    allowedOrigin = parsed.origin;
    inExamMode = true;
    await mainWindow.loadURL(parsed.toString());
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not open exam URL. Check server address." };
  }
});

ipcMain.handle("kiosk:quit", async () => {
  isQuitting = true;
  app.quit();
});

app.whenReady().then(createWindow);

app.on("will-quit", () => {
  if (monitorTimer) clearInterval(monitorTimer);
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
