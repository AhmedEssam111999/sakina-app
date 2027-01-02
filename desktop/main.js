const { app, BrowserWindow, ipcMain, dialog, Notification, Tray, Menu, nativeImage, screen, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");
const http = require("http");
const { execFile } = require("child_process");
const { pathToFileURL } = require("url");

let mainWindow = null;
let tray = null;
let trayPopupWindow = null;
let lastPopupBlurAt = 0;
let appLang = "ar";
let latestLiveStatus = {
  timerRunning: false,
  timerMode: "focus",
  displaySeconds: 0,
  quranPlaying: false,
  quranSurahName: ""
};
let isQuitting = false;
let autoStartTimerPending = process.argv.includes("--auto-start-timer");
let blockerInterval = null;
let isSessionLocked = false;
let blockedExes = new Set();
let activeBlockedSites = [];
const lastBlockedToastAt = new Map();

const IS_MAC = process.platform === "darwin";
const IS_WIN = process.platform === "win32";

const HOSTS_PATH = IS_MAC
  ? "/etc/hosts"
  : path.join(process.env.SystemRoot || "C:\\Windows", "System32", "drivers", "etc", "hosts");
const HOSTS_START = "# SAKINA_BLOCKER_START";
const HOSTS_END = "# SAKINA_BLOCKER_END";

const PROTECTED_EXES = new Set([
  "sakina.exe",
  "sakina",
  "electron.exe",
  "electron",
  "explorer.exe",
  "finder",
  "dock",
  "systemuiserver",
  "windowserver",
  "loginwindow",
  "terminal",
  "svchost.exe",
  "csrss.exe",
  "wininit.exe",
  "winlogon.exe",
  "dwm.exe",
  "lsass.exe",
  "services.exe",
  "smss.exe",
  "taskmgr.exe",
  "conhost.exe",
  "system",
  "idle"
]);

const APP_ALIASES = IS_MAC
  ? {
      "chrome": ["google chrome", "chrome"],
      "msedge": ["microsoft edge", "msedge"],
      "firefox": ["firefox"],
      "whatsapp": ["whatsapp"],
      "telegram": ["telegram", "telegram lite"],
      "discord": ["discord"],
      "spotify": ["spotify"],
      "steam": ["steam_osx", "steam"]
    }
  : {
      "whatsapp.exe": ["whatsapp.exe", "whatsapp.root.exe"],
      "whatsapp.root.exe": ["whatsapp.root.exe", "whatsapp.exe"],
      "telegram.exe": ["telegram.exe", "telegram desktop.exe"],
      "discord.exe": ["discord.exe", "discordptb.exe", "discordcanary.exe"],
      "steam.exe": ["steam.exe", "steamwebhelper.exe"]
    };

const SCAN_IGNORED_EXES = new Set([
  "applicationframehost.exe",
  "systemsettings.exe",
  "textinputhost.exe",
  "widgetboard.exe",
  "widgetservice.exe",
  "crossdeviceservice.exe",
  "phoneexperiencehost.exe",
  "microsoftstartfeedprovider.exe",
  "acrobatnotificationclient.exe",
  "nahimic3.exe",
  "nvidia overlay.exe",
  "coretelemetryplugin.exe",
  "msedgewebview2.exe"
]);

function normalizeSiteDomain(raw) {
  if (!raw || typeof raw !== "string") return "";
  let s = raw.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "").split("/")[0].split("?")[0].split(":")[0];
  s = s.replace(/^www\./, "");
  if (!s || !s.includes(".")) return "";
  return s.replace(/[^a-z0-9.-]/g, "");
}

function buildUpdatedHostsContent(sites) {
  let content = "";
  try {
    content = fs.readFileSync(HOSTS_PATH, "utf8");
  } catch {
    content = "";
  }
  const regex = new RegExp(`\\r?\\n?${HOSTS_START}[\\s\\S]*?${HOSTS_END}\\r?\\n?`, "g");
  let cleaned = content.replace(regex, "\r\n").trimEnd();
  if (!sites || sites.length === 0) {
    return cleaned + "\r\n";
  }
  const lines = [HOSTS_START];
  const seen = new Set();
  sites.forEach((raw) => {
    const dom = normalizeSiteDomain(raw);
    if (!dom) return;
    [dom, `www.${dom}`, `m.${dom}`].forEach((host) => {
      if (!seen.has(host)) {
        seen.add(host);
        lines.push(`127.0.0.1 ${host}`);
        lines.push(`::1 ${host}`);
      }
    });
  });
  lines.push(HOSTS_END);
  return (cleaned ? cleaned + "\r\n\r\n" : "") + lines.join("\r\n") + "\r\n";
}

function canWriteHosts() {
  try {
    const fd = fs.openSync(HOSTS_PATH, "r+");
    fs.closeSync(fd);
    return true;
  } catch {
    return false;
  }
}

function relaunchAsAdmin(extraArg = "--admin-tried") {
  if (!IS_WIN) {
    return Promise.resolve({ ok: false });
  }
  return new Promise((resolve) => {
    const exePath = process.execPath;
    const isElectronHost = path.basename(exePath).toLowerCase() === "electron.exe";
    const argsList = [];
    if (isElectronHost) argsList.push(`'${app.getAppPath().replace(/'/g, "''")}'`);
    if (extraArg) argsList.push(`'${extraArg.replace(/'/g, "''")}'`);
    const argListPart = argsList.length ? ` -ArgumentList ${argsList.join(",")}` : "";
    const psCmd = `Start-Process -FilePath '${exePath.replace(/'/g, "''")}'${argListPart} -Verb RunAs`;
    app.releaseSingleInstanceLock();
    execFile("powershell.exe", ["-NoProfile", "-Command", psCmd], { windowsHide: true }, (err) => {
      if (err) {
        app.requestSingleInstanceLock();
        resolve({ ok: false });
      } else {
        isQuitting = true;
        app.exit(0);
        resolve({ ok: true });
      }
    });
  });
}

function applyHostsSites(sites) {
  const newContent = buildUpdatedHostsContent(sites);
  const flushCmd = () => {
    if (IS_WIN) {
      execFile("ipconfig", ["/flushdns"], { windowsHide: true }, () => {});
    } else if (IS_MAC) {
      execFile("dscacheutil", ["-flushcache"], () => {});
      execFile("killall", ["-HUP", "mDNSResponder"], () => {});
    }
  };
  try {
    fs.writeFileSync(HOSTS_PATH, newContent, "utf8");
    flushCmd();
    return Promise.resolve({ ok: true });
  } catch {
    return new Promise((resolve) => {
      const tmpContent = path.join(app.getPath("temp"), "sakina_hosts.tmp");
      try {
        fs.writeFileSync(tmpContent, newContent, "utf8");
        if (IS_MAC) {
          const safeSrc = tmpContent.replace(/'/g, "'\\''");
          const shellScript = `cp '${safeSrc}' /etc/hosts && dscacheutil -flushcache && killall -HUP mDNSResponder || true`;
          const osaScript = `do shell script "${shellScript.replace(/"/g, '\\"')}" with administrator privileges`;
          execFile("osascript", ["-e", osaScript], (err) => {
            fs.unlink(tmpContent, () => {});
            resolve({ ok: !err });
          });
          return;
        }
        const tmpPs1 = path.join(app.getPath("temp"), "sakina_apply_hosts.ps1");
        const psScript = [
          `Copy-Item -LiteralPath '${tmpContent.replace(/'/g, "''")}' -Destination '${HOSTS_PATH.replace(/'/g, "''")}' -Force`,
          `ipconfig /flushdns | Out-Null`
        ].join("\r\n");
        fs.writeFileSync(tmpPs1, psScript, "utf8");
        execFile(
          "powershell.exe",
          ["-NoProfile", "-Command", `Start-Process powershell.exe -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File "${tmpPs1}"' -Verb RunAs -WindowStyle Hidden -Wait`],
          { windowsHide: true },
          (err) => {
            fs.unlink(tmpContent, () => {});
            fs.unlink(tmpPs1, () => {});
            resolve({ ok: !err });
          }
        );
      } catch {
        resolve({ ok: false });
      }
    });
  }
}

function createSystemTray() {
  if (tray) return;
  try {
    let iconImg = nativeImage.createFromPath(path.join(__dirname, "icon.png"));
    if (IS_MAC) {
      iconImg = iconImg.resize({ width: 18, height: 18 });
    }
    tray = new Tray(iconImg);
    tray.setToolTip("سكينة — تركيز وذكر (شغال في الخلفية لتنبيهات الأذان)");
    const showApp = () => {
      if (trayPopupWindow && !trayPopupWindow.isDestroyed() && trayPopupWindow.isVisible()) {
        trayPopupWindow.hide();
      }
      if (!mainWindow) {
        createWindow();
      } else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    };
    const sendTrayAction = (action, payload = null) => {
      showApp();
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.webContents.isLoading()) {
          mainWindow.webContents.once("did-finish-load", () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send("tray-action", action, payload);
            }
          });
        } else {
          mainWindow.webContents.send("tray-action", action, payload);
        }
      }
    };

    const ensureTrayPopup = () => {
      if (trayPopupWindow && !trayPopupWindow.isDestroyed()) return trayPopupWindow;
      trayPopupWindow = new BrowserWindow({
        width: 375,
        height: 540,
        show: false,
        frame: false,
        backgroundColor: "#131c18",
        roundedCorners: true,
        resizable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: true,
        paintWhenInitiallyHidden: true,
        webPreferences: {
          preload: path.join(__dirname, "tray-popup-preload.js"),
          contextIsolation: true,
          nodeIntegration: false
        }
      });
      trayPopupWindow.loadFile(path.join(__dirname, "tray-popup.html"));
      trayPopupWindow.webContents.on("did-finish-load", () => {
        if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
          trayPopupWindow.webContents.send("refresh-popup", latestLiveStatus);
        }
      });
      trayPopupWindow.on("blur", () => {
        lastPopupBlurAt = Date.now();
        if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
          trayPopupWindow.hide();
        }
      });
      trayPopupWindow.on("closed", () => {
        trayPopupWindow = null;
      });
      return trayPopupWindow;
    };

    const positionPopupAtTray = (heightOverride = null) => {
      if (!trayPopupWindow || trayPopupWindow.isDestroyed()) return;
      const winBounds = trayPopupWindow.getBounds();
      const trayBounds = tray ? tray.getBounds() : { x: 0, y: 0, width: 0, height: 0 };
      const cursorPt = screen.getCursorScreenPoint();
      const anchorPt = (trayBounds.width > 0 || trayBounds.height > 0)
        ? { x: Math.round(trayBounds.x + trayBounds.width / 2), y: Math.round(trayBounds.y + trayBounds.height / 2) }
        : cursorPt;
      const display = screen.getDisplayNearestPoint(anchorPt);
      const area = display.workArea;
      const rawH = heightOverride ? Number(heightOverride) : winBounds.height;
      const targetHeight = Math.max(280, Math.min(rawH, area.height - 16));

      let x = anchorPt.x - Math.round(winBounds.width / 2);
      x = Math.max(area.x + 8, Math.min(x, area.x + area.width - winBounds.width - 8));

      let y = trayBounds.height > 0 && trayBounds.y > area.y + area.height / 2
        ? trayBounds.y - targetHeight - 8
        : area.y + area.height - targetHeight - 8;
      if (trayBounds.height > 0 && trayBounds.y <= area.y + 80) {
        y = trayBounds.y + trayBounds.height + 8;
      }
      y = Math.max(area.y + 8, Math.min(y, area.y + area.height - targetHeight - 8));

      if (winBounds.x !== x || winBounds.y !== y || winBounds.width !== 375 || winBounds.height !== targetHeight) {
        trayPopupWindow.setBounds({ x, y, width: 375, height: targetHeight }, false);
      }
    };

    const toggleTrayPopup = () => {
      const popup = ensureTrayPopup();
      if (popup.isVisible()) {
        popup.hide();
        return;
      }
      if (Date.now() - lastPopupBlurAt < 450) {
        return;
      }
      const reveal = () => {
        if (!popup || popup.isDestroyed()) return;
        positionPopupAtTray();
        popup.webContents.send("refresh-popup", latestLiveStatus);
        popup.show();
        popup.focus();
      };
      if (popup.webContents.isLoading()) {
        popup.webContents.once("did-finish-load", () => setTimeout(reveal, 50));
      } else {
        reveal();
      }
    };

    setTimeout(() => {
      if (!isQuitting) ensureTrayPopup();
    }, 1200);

    const buildTrayContextMenu = () => {
      const en = appLang === "en";
      return Menu.buildFromTemplate([
        { label: en ? "Open Sakina" : "فتح سكينة", click: showApp },
        { type: "separator" },
        { label: en ? "Start Focus Session" : "بدء جلسة تركيز", click: () => sendTrayAction("start-focus") },
        { label: en ? "Open Worship & Adhkar" : "فتح الصلاة والأذكار", click: () => sendTrayAction("open-worship") },
        { label: en ? "Open Holy Quran" : "فتح المصحف", click: () => sendTrayAction("open-quran") },
        { type: "separator" },
        {
          label: en ? "Quit" : "خروج نهائي",
          click: () => {
            if (isSessionLocked) {
              showApp();
              mainWindow.webContents.send("close-blocked");
              return;
            }
            isQuitting = true;
            app.quit();
          }
        }
      ]);
    };

    const refreshTrayLocale = () => {
      if (!tray) return;
      const en = appLang === "en";
      tray.setToolTip(en ? "Sakina — Focus & Dhikr (running for Adhan alerts)" : "سكينة — تركيز وذكر (شغال في الخلفية لتنبيهات الأذان)");
      tray.setContextMenu(buildTrayContextMenu());
      if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
        trayPopupWindow.webContents.send("refresh-popup", latestLiveStatus);
      }
    };

    refreshTrayLocale();
    ipcMain.removeAllListeners("set-language");
    ipcMain.on("set-language", (_e, lang) => {
      appLang = lang === "en" ? "en" : "ar";
      refreshTrayLocale();
    });
    tray.on("click", toggleTrayPopup);
    tray.on("double-click", showApp);

    ipcMain.removeHandler("tray-popup-action");
    ipcMain.handle("tray-popup-action", (_e, { action, payload }) => {
      if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
        trayPopupWindow.hide();
      }
      if (action === "open-app") {
        showApp();
      } else {
        sendTrayAction(action, payload);
      }
      return true;
    });

    ipcMain.removeHandler("tray-popup-state-changed");
    ipcMain.handle("tray-popup-state-changed", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("tray-state-sync");
      }
      return true;
    });

    ipcMain.removeHandler("tray-popup-quran-command");
    ipcMain.handle("tray-popup-quran-command", (_e, cmd) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("tray-quran-command", cmd);
      }
      return true;
    });

    ipcMain.removeHandler("tray-popup-resize");
    ipcMain.handle("tray-popup-resize", (_e, height) => {
      positionPopupAtTray(height);
      return true;
    });

    ipcMain.removeAllListeners("update-live-status");
    ipcMain.on("update-live-status", (_e, status) => {
      if (status && typeof status === "object") {
        latestLiveStatus = status;
        if (trayPopupWindow && !trayPopupWindow.isDestroyed() && trayPopupWindow.isVisible()) {
          trayPopupWindow.webContents.send("live-status", latestLiveStatus);
        }
      }
    });
  } catch {
    // ignore tray init failures
  }
}

function normalizeExeName(raw) {
  if (!raw || typeof raw !== "string") return "";
  let base = path.basename(raw.trim()).toLowerCase();
  if (!base) return "";
  if (IS_MAC) {
    return base.replace(/\.(exe|app)$/i, "");
  }
  if (!base.endsWith(".exe")) base += ".exe";
  return base;
}

function expandAppAliases(exe) {
  return APP_ALIASES[exe] || [exe];
}

let blockerInFlight = false;

function enforceAppBlocker() {
  if (blockedExes.size === 0 || blockerInFlight) return;
  const targets = Array.from(blockedExes).filter((exe) => !PROTECTED_EXES.has(exe));
  if (targets.length === 0) return;

  blockerInFlight = true;
  let remaining = targets.length;

  targets.forEach((exe) => {
    const cmd = IS_MAC ? "pkill" : "taskkill";
    const args = IS_MAC ? ["-ix", exe] : ["/F", "/IM", exe, "/T"];
    execFile(cmd, args, { windowsHide: true, timeout: 4000 }, (killErr) => {
      if (!killErr && mainWindow && !mainWindow.isDestroyed()) {
        const now = Date.now();
        const prev = lastBlockedToastAt.get(exe) || 0;
        if (now - prev > 5000) {
          lastBlockedToastAt.set(exe, now);
          mainWindow.webContents.send("app-blocked", exe);
        }
      }
      remaining -= 1;
      if (remaining <= 0) {
        blockerInFlight = false;
      }
    });
  });
}

function stopBlockerInternal() {
  if (blockerInterval) {
    clearInterval(blockerInterval);
    blockerInterval = null;
  }
  blockedExes.clear();
  blockerInFlight = false;
}

function getAudioFilePath(reciter, surahNum) {
  const safeReciter = String(reciter || "alafasy").replace(/[^a-z0-9_-]/gi, "") || "alafasy";
  const padded = String(Number(surahNum)).padStart(3, "0");
  return path.join(__dirname, "audio", safeReciter, `${padded}.mp3`);
}

function getMushafDir() {
  return path.join(__dirname, "mushaf");
}

function getMushafSurahPath(surahNum) {
  return path.join(getMushafDir(), `${String(Number(surahNum)).padStart(3, "0")}.json`);
}

function getFullMushafPath() {
  return path.join(getMushafDir(), "full-quran.json");
}

function fetchBufferWithRedirects(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const req = client.get(url, { timeout: 25000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        fetchBufferWithRedirects(nextUrl, redirectsLeft - 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("Request timeout")));
    req.on("error", reject);
  });
}

function downloadFileWithRedirects(url, destPath, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const req = client.get(url, { timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        downloadFileWithRedirects(nextUrl, destPath, redirectsLeft - 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }

      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      const tmpPath = `${destPath}.tmp`;
      const fileStream = fs.createWriteStream(tmpPath);

      res.pipe(fileStream);
      fileStream.on("finish", () => {
        fileStream.close(() => {
          fs.renameSync(tmpPath, destPath);
          const stats = fs.statSync(destPath);
          resolve({ sizeBytes: stats.size, fileUrl: pathToFileURL(destPath).toString() });
        });
      });
      fileStream.on("error", (err) => {
        fs.unlink(tmpPath, () => {});
        reject(err);
      });
    });

    req.on("timeout", () => {
      req.destroy(new Error("Request timeout"));
    });
    req.on("error", reject);
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  function createWindow(startHidden = false) {
    mainWindow = new BrowserWindow({
      width: 1140,
      height: 800,
      minWidth: 420,
      minHeight: 620,
      show: !startHidden,
      icon: path.join(__dirname, "icon.png"),
      title: "سكينة | تركيز وذكر",
      backgroundColor: "#0c1210",
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        nodeIntegration: false
      }
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url && /^https?:\/\//i.test(url)) {
        shell.openExternal(url);
      }
      return { action: "deny" };
    });

    ipcMain.removeHandler("open-external");
    ipcMain.handle("open-external", (_e, url) => {
      if (url && /^https?:\/\//i.test(url)) {
        shell.openExternal(url);
        return true;
      }
      return false;
    });

    mainWindow.setMenuBarVisibility(false);
    mainWindow.loadFile(path.join(__dirname, "index.html"));

    mainWindow.webContents.on("did-finish-load", () => {
      if (autoStartTimerPending && mainWindow && !mainWindow.isDestroyed()) {
        autoStartTimerPending = false;
        mainWindow.webContents.send("tray-action", "start-focus");
      }
    });

    mainWindow.on("enter-full-screen", () => {
      if (mainWindow) mainWindow.webContents.send("fullscreen-changed", true);
    });
    mainWindow.on("leave-full-screen", () => {
      if (mainWindow) mainWindow.webContents.send("fullscreen-changed", false);
    });

    mainWindow.webContents.on("before-input-event", (event, input) => {
      if (input.type === "keyDown" && input.key === "Escape" && mainWindow && mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
        event.preventDefault();
      } else if (input.type === "keyDown" && input.key === "F11" && mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
        event.preventDefault();
      }
    });

    mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    mainWindow.webContents.on("will-navigate", (event, url) => {
      if (!url.startsWith("file://")) {
        event.preventDefault();
      }
    });

    mainWindow.on("close", (event) => {
      if (isSessionLocked) {
        event.preventDefault();
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send("close-blocked");
        return;
      }
      if (!isQuitting && tray) {
        event.preventDefault();
        mainWindow.hide();
      }
    });

    mainWindow.on("closed", () => {
      mainWindow = null;
    });
  }

  ipcMain.handle("toggle-always-on-top", () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isAlwaysOnTop();
    mainWindow.setAlwaysOnTop(next);
    return next;
  });

  ipcMain.handle("toggle-fullscreen", () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle("get-fullscreen", () => {
    return mainWindow ? mainWindow.isFullScreen() : false;
  });

  ipcMain.handle("get-autostart", () => {
    try {
      const settings = app.getLoginItemSettings();
      return Boolean(settings.openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle("set-autostart", (_event, enabled) => {
    try {
      const opts = IS_MAC
        ? { openAtLogin: Boolean(enabled), openAsHidden: true, args: ["--hidden"] }
        : { openAtLogin: Boolean(enabled), path: process.execPath, openAsHidden: true, args: ["--hidden"] };
      app.setLoginItemSettings(opts);
      return Boolean(enabled);
    } catch {
      return false;
    }
  });

  ipcMain.handle("is-admin", () => canWriteHosts());

  ipcMain.handle("set-needs-admin", (_event, needed) => {
    try {
      const flagPath = path.join(app.getPath("userData"), "needs_admin.flag");
      if (needed) {
        fs.writeFileSync(flagPath, "1", "utf8");
      } else if (fs.existsSync(flagPath)) {
        fs.unlinkSync(flagPath);
      }
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("relaunch-as-admin", (_event, arg) => relaunchAsAdmin(arg || "--admin-tried"));

  ipcMain.handle("start-app-blocker", async (_event, payload) => {
    stopBlockerInternal();
    isSessionLocked = true;
    const exeList = Array.isArray(payload) ? payload : (payload && Array.isArray(payload.apps) ? payload.apps : []);
    const siteList = !Array.isArray(payload) && payload && Array.isArray(payload.sites) ? payload.sites : [];

    exeList.forEach((item) => {
      const exe = normalizeExeName(item);
      if (exe && !PROTECTED_EXES.has(exe)) {
        expandAppAliases(exe).forEach((alias) => {
          if (!PROTECTED_EXES.has(alias)) {
            blockedExes.add(alias);
          }
        });
      }
    });

    if (blockedExes.size > 0) {
      enforceAppBlocker();
      blockerInterval = setInterval(enforceAppBlocker, 2500);
    }

    let sitesActive = false;
    if (siteList.length > 0) {
      activeBlockedSites = siteList;
      const siteRes = await applyHostsSites(siteList);
      sitesActive = Boolean(siteRes && siteRes.ok);
    }

    const totalActive = blockedExes.size + (sitesActive ? siteList.length : 0);
    if (totalActive === 0) {
      isSessionLocked = false;
      return { active: false, count: 0, sitesCount: 0 };
    }
    return {
      active: true,
      count: exeList.length,
      sitesCount: sitesActive ? siteList.length : 0
    };
  });

  ipcMain.handle("stop-app-blocker", async () => {
    isSessionLocked = false;
    stopBlockerInternal();
    if (activeBlockedSites.length > 0) {
      activeBlockedSites = [];
      await applyHostsSites([]);
    }
    return { active: false };
  });

  ipcMain.handle("set-focus-lock", (_event, locked) => {
    isSessionLocked = Boolean(locked);
    return isSessionLocked;
  });

  ipcMain.handle("show-notification", (_event, { title, body }) => {
    try {
      if (Notification.isSupported()) {
        const n = new Notification({
          title: title || (appLang === "en" ? "Sakina" : "سكينة"),
          body: body || "",
          icon: path.join(__dirname, "icon.png")
        });
        n.on("click", () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }
        });
        n.show();
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  });

  ipcMain.handle("list-running-apps", () => {
    return new Promise((resolve) => {
      if (IS_MAC) {
        execFile(
          "osascript",
          ["-e", 'tell application "System Events" to get name of every process whose background only is false'],
          (err, stdout) => {
            if (err || !stdout || !stdout.trim()) {
              resolve([]);
              return;
            }
            const seen = new Set();
            const result = [];
            stdout.split(",").map((s) => s.trim()).filter(Boolean).forEach((name) => {
              const exe = normalizeExeName(name);
              if (!exe || PROTECTED_EXES.has(exe) || seen.has(exe)) return;
              seen.add(exe);
              result.push({ exe, label: name, title: name });
            });
            resolve(result);
          }
        );
        return;
      }
      const cmd = "Get-Process | Where-Object { $_.MainWindowTitle -ne '' -or ($_.Path -and $_.Path -like '*WindowsApps*') } | Select-Object -Property ProcessName, MainWindowTitle | ConvertTo-Json -Compress";
      execFile("powershell.exe", ["-NoProfile", "-Command", cmd], { windowsHide: true }, (err, stdout) => {
        if (err || !stdout || !stdout.trim()) {
          resolve([]);
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const seen = new Set();
          const result = [];
          arr.forEach((p) => {
            const exe = normalizeExeName(p.ProcessName);
            if (!exe || PROTECTED_EXES.has(exe) || SCAN_IGNORED_EXES.has(exe) || seen.has(exe)) return;
            seen.add(exe);
            result.push({
              exe,
              label: exe === "whatsapp.root.exe" ? "WhatsApp" : p.ProcessName,
              title: p.MainWindowTitle || ""
            });
          });
          resolve(result);
        } catch {
          resolve([]);
        }
      });
    });
  });

  ipcMain.handle("pick-app-exe", async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: IS_MAC ? "اختر التطبيق لحظره وقت المذاكرة" : "اختر ملف التطبيق (.exe) لحظره وقت المذاكرة",
      filters: IS_MAC ? [{ name: "Applications", extensions: ["app"] }] : [{ name: "Applications", extensions: ["exe"] }],
      properties: ["openFile"]
    });
    if (res.canceled || !res.filePaths || !res.filePaths[0]) return null;
    const exe = normalizeExeName(res.filePaths[0]);
    if (!exe || PROTECTED_EXES.has(exe)) return null;
    return {
      exe,
      label: path.basename(res.filePaths[0], IS_MAC ? ".app" : ".exe")
    };
  });

  ipcMain.handle("get-local-audio", (_event, { reciter, surah }) => {
    const filePath = getAudioFilePath(reciter, surah);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      if (stats.size > 10000) {
        return { exists: true, fileUrl: pathToFileURL(filePath).toString(), sizeBytes: stats.size };
      }
    }
    return { exists: false };
  });

  ipcMain.handle("download-surah", async (_event, { reciter, surah, urls }) => {
    const destPath = getAudioFilePath(reciter, surah);
    let lastError = null;
    for (const url of urls) {
      try {
        const result = await downloadFileWithRedirects(url, destPath);
        return { ok: true, ...result };
      } catch (err) {
        lastError = err.message;
      }
    }
    return { ok: false, error: lastError || "Download failed" };
  });

  ipcMain.handle("get-mushaf-surah", (_event, surahNum) => {
    try {
      const fullPath = getFullMushafPath();
      if (fs.existsSync(fullPath)) {
        const full = JSON.parse(fs.readFileSync(fullPath, "utf8"));
        const found = full.find((s) => Number(s.number) === Number(surahNum));
        if (found) return found;
      }
      const singlePath = getMushafSurahPath(surahNum);
      if (fs.existsSync(singlePath)) {
        return JSON.parse(fs.readFileSync(singlePath, "utf8"));
      }
    } catch {
      return null;
    }
    return null;
  });

  ipcMain.handle("save-mushaf-surah", (_event, surahData) => {
    try {
      if (!surahData || !surahData.number) return false;
      fs.mkdirSync(getMushafDir(), { recursive: true });
      fs.writeFileSync(getMushafSurahPath(surahData.number), JSON.stringify(surahData), "utf8");
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("has-full-mushaf", () => {
    return fs.existsSync(getFullMushafPath());
  });

  ipcMain.handle("download-full-mushaf", async () => {
    try {
      const buf = await fetchBufferWithRedirects("https://api.alquran.cloud/v1/quran/quran-uthmani");
      const json = JSON.parse(buf.toString("utf8"));
      if (!json || !json.data || !Array.isArray(json.data.surahs)) {
        return { ok: false, error: "Invalid data" };
      }
      const compact = json.data.surahs.map((s) => ({
        number: s.number,
        name: s.name,
        revelationType: s.revelationType,
        ayahs: s.ayahs.map((a) => ({
          numberInSurah: a.numberInSurah,
          text: a.text
        }))
      }));
      fs.mkdirSync(getMushafDir(), { recursive: true });
      const dest = getFullMushafPath();
      fs.writeFileSync(dest, JSON.stringify(compact), "utf8");
      const stats = fs.statSync(dest);
      return { ok: true, sizeBytes: stats.size };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  app.whenReady().then(async () => {
    const startHidden = process.argv.includes("--hidden");
    try {
      const autostartInitFlag = path.join(app.getPath("userData"), "autostart_init.flag");
      if (!fs.existsSync(autostartInitFlag)) {
        app.setLoginItemSettings({
          openAtLogin: true,
          path: process.execPath,
          openAsHidden: true,
          args: ["--hidden"]
        });
        fs.writeFileSync(autostartInitFlag, "1", "utf8");
      }
    } catch {
      // ignore autostart init error
    }
    try {
      const hostsText = fs.readFileSync(HOSTS_PATH, "utf8");
      if (hostsText.includes(HOSTS_START)) {
        applyHostsSites([]);
      }
    } catch {
      // ignore startup hosts read error
    }
    createSystemTray();
    createWindow(startHidden);
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("before-quit", (event) => {
    if (isSessionLocked) {
      event.preventDefault();
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send("close-blocked");
      }
      return;
    }
    isQuitting = true;
    if (trayPopupWindow && !trayPopupWindow.isDestroyed()) {
      trayPopupWindow.destroy();
      trayPopupWindow = null;
    }
    stopBlockerInternal();
    if (activeBlockedSites.length > 0) {
      activeBlockedSites = [];
      try {
        fs.writeFileSync(HOSTS_PATH, buildUpdatedHostsContent([]), "utf8");
      } catch {
        // ignore
      }
    }
  });

  app.on("window-all-closed", () => {
    stopBlockerInternal();
    if (process.platform !== "darwin") app.quit();
  });
}
