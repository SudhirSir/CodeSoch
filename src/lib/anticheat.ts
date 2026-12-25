// Client-side browser anti-cheat & environment integrity scanner

export interface EnvironmentScanResult {
  isFullscreenSupported: boolean;
  isFullscreenActive: boolean;
  multiMonitorDetected: boolean;
  extensionsSuspected: string[];
  devToolsSuspected: boolean;
  screenShareBlocked: boolean;
  browserInfo: string;
}

const KNOWN_EXTENSION_SELECTORS = [
  "grammarly-desktop-integration",
  "[data-grammarly-shadow-root]",
  "#monica-content-root",
  "[data-chatgpt-extension]",
  "#chat-gpt-container",
  "[data-quillbot-extension]",
  "#loom-companion-mv3",
  "iframe[src^='chrome-extension://']",
  "script[src^='chrome-extension://']",
  "link[href^='chrome-extension://']",
];

export function detectInjectedExtensions(): string[] {
  if (typeof document === "undefined") return [];
  const findings: string[] = [];

  for (const sel of KNOWN_EXTENSION_SELECTORS) {
    try {
      if (document.querySelector(sel)) {
        findings.push(`Matched DOM signature: ${sel}`);
      }
    } catch {
      // Ignore invalid selector issues
    }
  }

  // Inspect performance resources for extension-injected assets
  try {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const extUrls = entries.filter(
      (e) =>
        e.name.startsWith("chrome-extension://") ||
        e.name.startsWith("moz-extension://")
    );
    if (extUrls.length > 0) {
      findings.push(`Detected ${extUrls.length} browser extension resource(s)`);
    }
  } catch {
    // Ignore if Performance API restricted
  }

  return Array.from(new Set(findings));
}

export function detectMultiMonitor(): boolean {
  if (typeof window === "undefined") return false;
  const screenObj = window.screen as Screen & { isExtended?: boolean };
  return Boolean(screenObj.isExtended);
}

export function detectDevToolsHeuristic(): boolean {
  if (typeof window === "undefined") return false;
  const widthDiff = window.outerWidth - window.innerWidth;
  const heightDiff = window.outerHeight - window.innerHeight;
  // Threshold accounts for standard browser chrome & bookmarks bar
  return widthDiff > 220 || heightDiff > 220;
}

export function runEnvironmentScan(): EnvironmentScanResult {
  if (typeof document === "undefined") {
    return {
      isFullscreenSupported: false,
      isFullscreenActive: false,
      multiMonitorDetected: false,
      extensionsSuspected: [],
      devToolsSuspected: false,
      screenShareBlocked: true,
      browserInfo: "SSR",
    };
  }

  return {
    isFullscreenSupported: Boolean(document.documentElement.requestFullscreen),
    isFullscreenActive: Boolean(document.fullscreenElement),
    multiMonitorDetected: detectMultiMonitor(),
    extensionsSuspected: detectInjectedExtensions(),
    devToolsSuspected: detectDevToolsHeuristic(),
    screenShareBlocked: Boolean(navigator.mediaDevices?.getDisplayMedia),
    browserInfo: navigator.userAgent.slice(0, 90),
  };
}

export async function requestExamFullscreen(): Promise<boolean> {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    return Boolean(document.fullscreenElement);
  } catch {
    return false;
  }
}

export async function exitExamFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore
  }
}
