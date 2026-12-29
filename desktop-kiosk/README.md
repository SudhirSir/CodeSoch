# CodeSoch Secure Browser (Desktop Kiosk App)

OS-level locked exam browser for **CodeSoch** by **SUDHIR TUTORIALS** built with Electron.

## Protections Included
- **Capture Protection (`setContentProtection(true)`):** On Windows (`SetWindowDisplayAffinity`), screen-sharing & recording apps (**Zoom, AnyDesk, TeamViewer, OBS, Snipping Tool, PrintScreen**) capture a **black screen** instead of exam questions.
- **OS Running-Process Scanner (`src/blocked-processes.js`):** Scans running OS processes before launch and every 4 seconds during the exam for:
  - Remote desktop & screen-share tools (`AnyDesk`, `TeamViewer`, `RustDesk`, `UltraViewer`, `Zoom`, `Discord`, `OBS`, `Parsec`, `RDP/mstsc`, `VNC`, `Chrome Remote Desktop`, `Skype`, `Webex`)
  - Automation & macro scripts (`AutoHotkey`, `AutoIt`, `TinyTask`, `MacroRecorder`, `Pulover`, `CheatEngine`)
  - Virtual machines (`VMware`, `VirtualBox`, `QEMU`)
- **Hard Kiosk Lockdown:** Fullscreen kiosk window, `alwaysOnTop`, `frame: false`, `devTools: false`, navigation origin lock, popups blocked.
- **Single-Monitor Enforcement:** Blocks launch and pauses the exam if a secondary monitor is detected or plugged in mid-exam.
- **Global Shortcut Blocking:** Swallows `F12`, `PrintScreen`, `Ctrl+Shift+I/J/C`, `Ctrl+U/P/S`.
- **Verified Kiosk Client Header:** Sends `X-CodeSoch-Kiosk: 1` and `X-CodeSoch-Kiosk-Version` on every request to your CodeSoch server.
- **Proctor / Testing Exit Shortcut:** **`Ctrl + Shift + Q`** (opens confirmation dialog).

## Run Locally (Windows / macOS)

```bash
cd desktop-kiosk
npm install
npm start
```

By default it points to `http://localhost:3000/student/academic`. Override via env var:

```bash
# PowerShell
$env:CODESOCH_URL="https://exams.sudhirtutorials.me/student/academic"
npm start
```

## Build Standalone Windows `.exe` Installer

```bash
cd desktop-kiosk
npm run dist:win
```

Outputs NSIS installer + portable `.exe` inside `desktop-kiosk/dist/`.

> **Production signing note:** For distribution to colleges without Windows SmartScreen warnings, sign the generated `.exe` with an EV/OV code-signing certificate.
