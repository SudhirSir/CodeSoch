/**
 * Strict OS-Level Process & VM Scanner for CodeSoch Secure Browser.
 * Blocks ALL other browsers, remote/screen-share apps, scripts, VMs,
 * chat apps, terminals, and screen-capture tools during exams.
 */
const { execFile } = require("child_process");

const BLOCKED_RULES = [
  // Other Web Browsers (strict single-app exam mode)
  { key: "chrome", label: "Google Chrome Browser", category: "BROWSER", kill: true },
  { key: "msedge", label: "Microsoft Edge Browser", category: "BROWSER", kill: true },
  { key: "firefox", label: "Mozilla Firefox Browser", category: "BROWSER", kill: true },
  { key: "brave", label: "Brave Browser", category: "BROWSER", kill: true },
  { key: "opera", label: "Opera Browser", category: "BROWSER", kill: true },
  { key: "vivaldi", label: "Vivaldi Browser", category: "BROWSER", kill: true },
  { key: "safari", label: "Safari Browser", category: "BROWSER", kill: true },
  { key: "arc", label: "Arc Browser", category: "BROWSER", kill: true },

  // Remote desktop & screen sharing tools
  { key: "anydesk", label: "AnyDesk (Remote Desktop)", category: "SCREEN_SHARE", kill: true },
  { key: "teamviewer", label: "TeamViewer (Remote Desktop)", category: "SCREEN_SHARE", kill: true },
  { key: "rustdesk", label: "RustDesk (Remote Desktop)", category: "SCREEN_SHARE", kill: true },
  { key: "ultraviewer", label: "UltraViewer (Remote Desktop)", category: "SCREEN_SHARE", kill: true },
  { key: "ammyy", label: "Ammyy Admin", category: "SCREEN_SHARE", kill: true },
  { key: "supremo", label: "Supremo Remote", category: "SCREEN_SHARE", kill: true },
  { key: "splashtop", label: "Splashtop", category: "SCREEN_SHARE", kill: true },
  { key: "parsec", label: "Parsec (Screen Share)", category: "SCREEN_SHARE", kill: true },
  { key: "tvnserver", label: "TightVNC Server", category: "SCREEN_SHARE", kill: true },
  { key: "vncviewer", label: "VNC Viewer", category: "SCREEN_SHARE", kill: true },
  { key: "remoting_host", label: "Chrome Remote Desktop", category: "SCREEN_SHARE", kill: true },
  { key: "mstsc", label: "Windows Remote Desktop (RDP)", category: "SCREEN_SHARE", kill: true },
  { key: "zoom", label: "Zoom", category: "SCREEN_SHARE", kill: true },
  { key: "teams", label: "Microsoft Teams", category: "SCREEN_SHARE", kill: true },
  { key: "ms-teams", label: "Microsoft Teams", category: "SCREEN_SHARE", kill: true },
  { key: "discord", label: "Discord", category: "SCREEN_SHARE", kill: true },
  { key: "slack", label: "Slack", category: "SCREEN_SHARE", kill: true },
  { key: "whatsapp", label: "WhatsApp Desktop", category: "CHAT", kill: true },
  { key: "telegram", label: "Telegram Desktop", category: "CHAT", kill: true },
  { key: "skype", label: "Skype", category: "SCREEN_SHARE", kill: true },
  { key: "webex", label: "Cisco Webex", category: "SCREEN_SHARE", kill: true },
  { key: "obs64", label: "OBS Studio (Screen Recorder)", category: "SCREEN_SHARE", kill: true },
  { key: "obs32", label: "OBS Studio (Screen Recorder)", category: "SCREEN_SHARE", kill: true },
  { key: "snippingtool", label: "Snipping Tool", category: "CAPTURE", kill: true },
  { key: "screenclippinghost", label: "Screen Clipping Host", category: "CAPTURE", kill: true },
  { key: "lightshot", label: "Lightshot Screenshot", category: "CAPTURE", kill: true },
  { key: "sharex", label: "ShareX Screen Capture", category: "CAPTURE", kill: true },

  // Automation & auto-typer scripting tools
  { key: "autohotkey", label: "AutoHotkey (Automation Script)", category: "SCRIPT", kill: true },
  { key: "autoit3", label: "AutoIt (Automation Script)", category: "SCRIPT", kill: true },
  { key: "tinytask", label: "TinyTask (Macro Recorder)", category: "SCRIPT", kill: true },
  { key: "macrorecorder", label: "Macro Recorder", category: "SCRIPT", kill: true },
  { key: "pulover", label: "Pulover Macro Creator", category: "SCRIPT", kill: true },
  { key: "cheatengine", label: "Cheat Engine", category: "SCRIPT", kill: true },

  // Virtual machine processes
  { key: "vmware-vmx", label: "VMware Virtual Machine", category: "VM", kill: false },
  { key: "virtualbox", label: "VirtualBox VM", category: "VM", kill: false },
  { key: "vboxheadless", label: "VirtualBox Headless", category: "VM", kill: false },
  { key: "qemu-system", label: "QEMU Virtual Machine", category: "VM", kill: false },
];

// Exclude Windows/host background services that match substrings accidentally
const IGNORE_PROCESS_NAMES = new Set([
  "msedgewebview2.exe",
  "searchhost.exe",
]);

function listProcesses() {
  return new Promise((resolve) => {
    if (process.platform === "win32") {
      execFile(
        "tasklist",
        ["/FO", "CSV", "/NH"],
        { windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => {
          if (err || !stdout) return resolve([]);
          const names = [];
          for (const line of stdout.split(/\r?\n/)) {
            const m = line.match(/^"([^"]+)"/);
            if (m && m[1]) names.push(m[1].trim());
          }
          resolve(names);
        }
      );
    } else {
      execFile("ps", ["-axo", "comm="], { maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
        if (err || !stdout) return resolve([]);
        resolve(
          stdout
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        );
      });
    }
  });
}

function detectVirtualMachineGuest() {
  return new Promise((resolve) => {
    if (process.platform !== "win32") return resolve(null);
    execFile(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        "(Get-CimInstance Win32_ComputerSystem | Select-Object -ExpandProperty Model) + ' ' + (Get-CimInstance Win32_ComputerSystem | Select-Object -ExpandProperty Manufacturer)",
      ],
      { windowsHide: true, timeout: 4000 },
      (err, stdout) => {
        if (err || !stdout) return resolve(null);
        const s = stdout.toLowerCase();
        if (
          s.includes("vmware") ||
          s.includes("virtualbox") ||
          s.includes("vbox") ||
          s.includes("qemu") ||
          s.includes("kvm") ||
          s.includes("parallels") ||
          s.includes("virtual machine")
        ) {
          return resolve(stdout.trim());
        }
        resolve(null);
      }
    );
  });
}

async function scanBlockedProcesses() {
  const running = await listProcesses();
  const hits = new Map();

  for (const procName of running) {
    const lower = procName.toLowerCase();
    if (IGNORE_PROCESS_NAMES.has(lower)) continue;
    for (const rule of BLOCKED_RULES) {
      if (lower.includes(rule.key) && !hits.has(rule.key)) {
        hits.set(rule.key, {
          processName: procName,
          label: rule.label,
          category: rule.category,
          canKill: Boolean(rule.kill),
        });
      }
    }
  }

  return Array.from(hits.values());
}

function killBlockedApps(blockedApps) {
  return new Promise((resolve) => {
    const killable = blockedApps.filter((a) => a.canKill);
    if (killable.length === 0) return resolve();

    let remaining = killable.length;
    const done = () => {
      remaining -= 1;
      if (remaining <= 0) setTimeout(resolve, 900);
    };

    for (const app of killable) {
      if (process.platform === "win32") {
        execFile(
          "taskkill",
          ["/F", "/T", "/IM", app.processName],
          { windowsHide: true },
          done
        );
      } else {
        execFile("pkill", ["-9", "-f", app.processName], done);
      }
    }
  });
}

module.exports = {
  scanBlockedProcesses,
  killBlockedApps,
  detectVirtualMachineGuest,
  BLOCKED_RULES,
};
