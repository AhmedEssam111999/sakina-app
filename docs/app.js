(function () {
  "use strict";

  const STORAGE_KEY = "sakina_app_v1";
  const RING_CIRCUMFERENCE = 2 * Math.PI * 106; // ~666

  const PRAYER_LABELS = [
    { key: "Fajr", name: "الفجر", obligatory: true },
    { key: "Sunrise", name: "الشروق", obligatory: false },
    { key: "Dhuhr", name: "الظهر", obligatory: true },
    { key: "Asr", name: "العصر", obligatory: true },
    { key: "Maghrib", name: "المغرب", obligatory: true },
    { key: "Isha", name: "العشاء", obligatory: true }
  ];

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      theme: "dark",
      activePage: "study",
      focusMins: 25,
      breakMins: 5,
      longBreakMins: 15,
      flowMinMins: 20,
      cycleCount: 0,
      alarmEnabled: true,
      autoNext: true,
      reciter: "alafasy",
      surah: 67,
      quranLoop: false,
      quranAutoNext: true,
      quranVolume: 40,
      city: "Cairo,Egypt",
      customCity: "",
      lang: "ar",
      todos: [],
      dailyDate: getTodayKey(),
      sessionsCompleted: 0,
      prayersDone: {},
      sunnahDone: { duha: false, shaf: false, witr: false, taraweeh: false },
      adhkarCounts: {},
      notifiedPrayers: {},
      notifiedPrePrayers: {},
      notifiedAdhkarEnding: {},
      prayerAlertEnabled: true,
      prePrayerAlertEnabled: true,
      prayerCache: null,
      lastMorningAsrResetDate: null,
      mushafMode: "surah",
      mushafSurah: 1,
      mushafPage: 1,
      mushafFontSize: 26,
      mushafBookmark: null,
      kahfDoneFriday: null,
      kahfNotifiedFriday: null,
      blockerEnabled: true,
      blockedApps: ["chrome.exe", "discord.exe", "telegram.exe"],
      blockedSites: [],
      androidLockEnabled: true,
      androidLockMode: "strict",
      androidBlockedPackages: [
        "com.google.android.youtube",
        "com.zhiliaoapp.musically",
        "com.instagram.android",
        "com.facebook.katana"
      ],
      pinnedTask: null,
      studyNote: "",
      tomorrowPriority: "",
      wirdDates: [],
      weeklyLog: {},
      monthlyLog: {},
      yearlyLog: {},
      ramadanLog: {},
      popupTasbeeh: { phraseKey: "subhan", count: 0, target: 33 },
      celebratedSeasons: {},
      fridaySalawat: { key: null, count: 0 },
      onboarded: false,
      welcomeShownV2: false
    };
  }

  function resetCategoryAdhkar(catKey) {
    const items = window.APP_DATA.adhkarCategories[catKey] || [];
    items.forEach((item) => {
      delete state.adhkarCounts[item.id];
    });
  }

  function resetDailyData(targetState) {
    targetState.dailyDate = getTodayKey();
    targetState.sessionsCompleted = 0;
    targetState.prayersDone = {};
    targetState.sunnahDone = { duha: false, shaf: false, witr: false, taraweeh: false };
    targetState.notifiedPrayers = {};
    targetState.notifiedPrePrayers = {};
    targetState.notifiedAdhkarEnding = {};
    if (targetState.tomorrowPriority && targetState.tomorrowPriority.trim()) {
      const nextText = targetState.tomorrowPriority.trim();
      if (!Array.isArray(targetState.todos)) targetState.todos = [];
      targetState.todos.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: nextText,
        subtasks: []
      });
      targetState.tomorrowPriority = "";
    }
    // Reset evening & sleep adhkar after 12:00 AM (and morning for the new day)
    ["morning", "evening", "sleep"].forEach((catKey) => {
      const items = window.APP_DATA.adhkarCategories[catKey] || [];
      items.forEach((item) => {
        delete targetState.adhkarCounts[item.id];
      });
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const state = { ...defaultState(), ...parsed };
      if (!("onboarded" in parsed)) {
        state.onboarded = Boolean(
          parsed.sessionsCompleted > 0 ||
          (Array.isArray(parsed.todos) && parsed.todos.length > 0) ||
          parsed.prayerCache ||
          (Array.isArray(parsed.wirdDates) && parsed.wirdDates.length > 0)
        );
      }
      if (state.dailyDate !== getTodayKey()) {
        resetDailyData(state);
      }
      return state;
    } catch {
      return defaultState();
    }
  }

  const state = loadState();

  const I18N = window.SAKINA_I18N || {
    applyStatic: () => {},
    tr: (a) => a,
    translateExact: (s) => s,
    PRAYER_NAMES_EN: {},
    RECITER_NAMES_EN: {},
    ADHKAR_NOTES_EN: {},
    STUDY_REMINDERS_EN: []
  };
  const isEn = () => state.lang === "en";
  const tr = (arText, enText) => (state.lang === "en" ? enText : arText);
  const fmtNum = (num) => (state.lang === "en" ? String(num) : String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]));

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  // DOM Elements
  const $ = (id) => document.getElementById(id);

  const el = {
    tabStudy: $("tab-study"),
    tabWorship: $("tab-worship"),
    tabQuran: $("tab-quran"),
    tabStats: $("tab-stats"),
    mobTabStudy: $("mob-tab-study"),
    mobTabWorship: $("mob-tab-worship"),
    mobTabQuran: $("mob-tab-quran"),
    mobTabStats: $("mob-tab-stats"),
    mobNextPrayerName: $("mob-next-prayer-name"),
    mobNextPrayerTime: $("mob-next-prayer-time"),
    mobSessionsCount: $("mob-sessions-count"),
    mobPrayersCount: $("mob-prayers-count"),
    mobileKahfDot: $("mobile-kahf-dot"),
    studyGrid: $("study-grid"),
    worshipGrid: $("worship-grid"),
    mobSubTimer: $("mob-sub-timer"),
    mobSubTodos: $("mob-sub-todos"),
    mobTodosBadge: $("mob-todos-badge"),
    mobSubPrayers: $("mob-sub-prayers"),
    mobSubAdhkar: $("mob-sub-adhkar"),
    pageStudy: $("page-study"),
    pageWorship: $("page-worship"),
    pageQuran: $("page-quran"),
    pageStats: $("page-stats"),
    kahfTabDot: $("kahf-tab-dot"),
    btnTheme: $("btn-theme"),
    iconSun: $("icon-sun"),
    iconMoon: $("icon-moon"),
    btnLang: $("btn-lang"),
    btnDeepFocus: $("btn-deep-focus"),
    iconExpand: $("icon-expand"),
    iconCompress: $("icon-compress"),
    btnExitFocus: $("btn-exit-focus"),
    summarySessions: $("summary-sessions-count"),
    summaryPrayers: $("summary-prayers-count"),
    summaryNextPrayerName: $("summary-next-prayer-name"),
    summaryNextPrayerTime: $("summary-next-prayer-time"),
    btnAlwaysTop: $("btn-always-top"),

    // Timer
    timerCard: document.querySelector(".timer-card"),
    modeFocus: $("mode-focus"),
    modeFlow: $("mode-flow"),
    modeBreak: $("mode-break"),
    btnToggleSettings: $("btn-toggle-settings"),
    btnTimerFullscreen: $("btn-timer-fullscreen"),
    timerFsExpand: $("timer-fs-expand"),
    timerFsCompress: $("timer-fs-compress"),
    labelTimerFs: $("label-timer-fs"),
    timerSettings: $("timer-settings"),
    inputFocusMins: $("input-focus-mins"),
    inputBreakMins: $("input-break-mins"),
    inputLongBreakMins: $("input-long-break-mins"),
    inputFlowMinMins: $("input-flow-min-mins"),
    desktopAutostartRow: $("desktop-autostart-row"),
    toggleAutostart: $("toggle-autostart"),
    btnExportData: $("btn-export-data"),
    btnImportData: $("btn-import-data"),
    inputImportFile: $("input-import-file"),
    cycleDots: $("cycle-dots"),
    pinnedTaskPill: $("pinned-task-pill"),
    pinnedTaskText: $("pinned-task-text"),
    btnPinnedDone: $("btn-pinned-done"),
    btnUnpinTask: $("btn-unpin-task"),
    btnToggleCollapseAll: $("btn-toggle-collapse-all"),
    btnToggleNote: $("btn-toggle-note"),
    studyNoteWrap: $("study-note-wrap"),
    studyNoteInput: $("study-note-input"),
    tomorrowPriorityInput: $("tomorrow-priority-input"),
    blockerSitePresets: $("blocker-site-presets"),
    blockerSiteForm: $("blocker-site-form"),
    inputCustomSite: $("input-custom-site"),
    blockerSiteChips: $("blocker-site-chips"),
    toggleAlarm: $("toggle-alarm"),
    toggleAutoNext: $("toggle-auto-next"),
    btnTestAlarm: $("btn-test-alarm"),
    ringProgress: $("ring-progress"),
    timerStateLabel: $("timer-state-label"),
    timerDisplay: $("timer-display"),
    timerSubHint: $("timer-sub-hint"),
    btnTimerStart: $("btn-timer-start"),
    iconPlay: $("icon-play"),
    iconPause: $("icon-pause"),
    labelStartBtn: $("label-start-btn"),
    btnTimerReset: $("btn-timer-reset"),
    btnTimerSkip: $("btn-timer-skip"),

    // Quran
    quranCard: document.querySelector(".quran-card"),
    btnQuranExpand: $("btn-quran-expand"),
    btnQuranToggle: $("btn-quran-toggle"),
    quranIconPlay: $("quran-icon-play"),
    quranIconPause: $("quran-icon-pause"),
    quranBtnLabel: $("quran-btn-label"),
    quranStatusText: $("quran-status-text"),
    selectSurah: $("select-surah"),
    reciterPicker: $("reciter-picker"),
    btnReciterPicker: $("btn-reciter-picker"),
    reciterCurrentName: $("reciter-current-name"),
    reciterDropdown: $("reciter-dropdown"),
    reciterSearchInput: $("reciter-search-input"),
    reciterList: $("reciter-list"),
    toggleQuranAutoNext: $("toggle-quran-auto-next"),
    toggleQuranLoop: $("toggle-quran-loop"),
    quranVolume: $("quran-volume"),
    quranProgressWrap: $("quran-progress-wrap"),
    quranCurrentTime: $("quran-current-time"),
    quranDuration: $("quran-duration"),
    quranSeek: $("quran-seek"),
    btnDownloadSurah: $("btn-download-surah"),

    // Todos
    todoForm: $("todo-form"),
    todoInput: $("todo-input"),
    todoList: $("todo-list"),
    todoEmpty: $("todo-empty"),
    todoCounter: $("todo-counter"),
    btnClearDone: $("btn-clear-done"),
    niyyahQuote: $("niyyah-quote"),

    // Worship
    selectCity: $("select-city"),
    btnDetectLocation: $("btn-detect-location"),
    btnOpenQibla: $("btn-open-qibla"),
    btnRefreshPrayers: $("btn-refresh-prayers"),
    cityCustomForm: $("city-custom-form"),
    inputCustomCity: $("input-custom-city"),
    prayerDateLine: $("prayer-date-line"),
    nextPrayerName: $("next-prayer-name"),
    nextPrayerCountdown: $("next-prayer-countdown"),
    prayersList: $("prayers-list"),
    checkDuha: $("check-duha"),
    checkShaf: $("check-shaf"),
    checkWitr: $("check-witr"),
    checkTaraweeh: $("check-taraweeh"),
    taraweehChip: $("taraweeh-chip"),
    ramadanGarland: $("ramadan-garland"),
    seasonBadgePill: $("season-badge-pill"),
    togglePrayerAlert: $("toggle-prayer-alert"),
    togglePrePrayerAlert: $("toggle-pre-prayer-alert"),

    // Adhkar
    adhkarList: $("adhkar-list"),
    adhkarProgressText: $("adhkar-progress-text"),
    adhkarProgressFill: $("adhkar-progress-fill"),
    btnResetAdhkar: $("btn-reset-adhkar"),

    // Toast
    toast: $("toast"),
    toastTitle: $("toast-title"),
    toastMsg: $("toast-msg"),
    btnToastClose: $("btn-toast-close"),

    // Mushaf Reader & Kahf
    kahfBanner: $("kahf-banner"),
    kahfWindowLabel: $("kahf-window-label"),
    btnOpenKahf: $("btn-open-kahf"),
    checkKahfDone: $("check-kahf-done"),
    fridaySalawatBar: $("friday-salawat-bar"),
    fridaySalawatLabel: $("friday-salawat-label"),
    btnFridaySalawatTap: $("btn-friday-salawat-tap"),
    fridaySalawatCount: $("friday-salawat-count"),
    btnFridaySalawatDismiss: $("btn-friday-salawat-dismiss"),
    mushafCard: $("mushaf-card"),
    mushafReader: $("mushaf-reader"),
    btnMushafToolsToggle: $("btn-mushaf-tools-toggle"),
    btnPrevPage: $("btn-prev-page"),
    btnNextPage: $("btn-next-page"),
    btnBottomPrevPage: $("btn-bottom-prev-page"),
    btnBottomNextPage: $("btn-bottom-next-page"),
    mushafBottomPageLabel: $("mushaf-bottom-page-label"),
    mushafPageInput: $("mushaf-page-input"),
    btnBookmarkPage: $("btn-bookmark-page"),
    mushafSurahSelect: $("mushaf-surah-select"),
    btnResumeBookmark: $("btn-resume-bookmark"),
    btnFontDec: $("btn-font-dec"),
    btnFontInc: $("btn-font-inc"),
    btnDownloadMushaf: $("btn-download-mushaf"),
    mushafSurahTitle: $("mushaf-surah-title"),
    mushafSurahMeta: $("mushaf-surah-meta"),
    mushafBismillah: $("mushaf-bismillah"),
    mushafAyahs: $("mushaf-ayahs"),

    // Desktop App Blocker
    btnToggleBlocker: $("btn-toggle-blocker"),
    labelBlockerBtn: $("label-blocker-btn"),
    blockerPanel: $("blocker-panel"),
    toggleBlockerEnabled: $("toggle-blocker-enabled"),
    blockerPresets: $("blocker-presets"),
    btnScanApps: $("btn-scan-apps"),
    btnPickExe: $("btn-pick-exe"),
    blockerRunningList: $("blocker-running-list"),
    blockerCustomForm: $("blocker-custom-form"),
    inputCustomExe: $("input-custom-exe"),
    blockerSelectedChips: $("blocker-selected-chips"),
    blockerActivePill: $("blocker-active-pill"),
    blockerActiveText: $("blocker-active-text"),
    btnPrayerAnchor: $("btn-prayer-anchor"),
    weeklyBarakahText: $("weekly-barakah-text"),
    checkWirdDone: $("check-wird-done"),
    btnRamadanJuz: $("btn-ramadan-juz"),
    wirdStreak: $("wird-streak"),
    statsPeriodSubtitle: $("stats-period-subtitle"),
    statsVerdictCard: $("stats-verdict-card"),
    statsVerdictIcon: $("stats-verdict-icon"),
    statsVerdictTitle: $("stats-verdict-title"),
    statsVerdictMsg: $("stats-verdict-msg"),
    statsKpiGrid: $("stats-kpi-grid"),
    statsChartCard: $("stats-chart-card"),
    statsChartTitle: $("stats-chart-title"),
    statsChartLegend: $("stats-chart-legend"),
    statsBars: $("stats-bars"),
    androidLockSettingRow: $("android-lock-setting-row"),
    selectAndroidLockMode: $("select-android-lock-mode"),
    btnAndroidOverlayPerm: $("btn-android-overlay-perm"),
    btnAndroidUsagePerm: $("btn-android-usage-perm"),
    androidSelectivePanel: $("android-selective-panel"),
    androidAppPresets: $("android-app-presets"),
    btnAndroidScanApps: $("btn-android-scan-apps"),
    androidBlockedCount: $("android-blocked-count"),
    androidInstalledAppsList: $("android-installed-apps-list"),
    androidLockPill: $("android-lock-pill"),
    androidLockPillText: $("android-lock-pill-text")
  };

  // ---------------------------
  // Theme & Navigation
  // ---------------------------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "light") {
      el.iconSun.classList.add("hidden");
      el.iconMoon.classList.remove("hidden");
    } else {
      el.iconSun.classList.remove("hidden");
      el.iconMoon.classList.add("hidden");
    }
    if (window.SakinaAndroid && typeof window.SakinaAndroid.setThemeMode === "function") {
      window.SakinaAndroid.setThemeMode(theme === "light");
    }
  }

  function switchPage(page) {
    state.activePage = page;
    saveState();
    el.tabStudy.classList.toggle("active", page === "study");
    el.tabWorship.classList.toggle("active", page === "worship");
    el.tabQuran.classList.toggle("active", page === "quran");
    if (el.tabStats) el.tabStats.classList.toggle("active", page === "stats");
    if (el.mobTabStudy) el.mobTabStudy.classList.toggle("active", page === "study");
    if (el.mobTabWorship) el.mobTabWorship.classList.toggle("active", page === "worship");
    if (el.mobTabQuran) el.mobTabQuran.classList.toggle("active", page === "quran");
    if (el.mobTabStats) el.mobTabStats.classList.toggle("active", page === "stats");
    el.pageStudy.classList.toggle("active", page === "study");
    el.pageWorship.classList.toggle("active", page === "worship");
    el.pageQuran.classList.toggle("active", page === "quran");
    if (el.pageStats) el.pageStats.classList.toggle("active", page === "stats");
    if (page === "worship") {
      ensurePrayerTimesLoaded();
    } else if (page === "quran") {
      renderMushafCurrentView();
      updateKahfReminder();
      updateRamadanUI();
    } else if (page === "stats") {
      renderStatsPage();
    }
  }

  function syncFullscreenIcon(isFs) {
    el.iconExpand.classList.toggle("hidden", isFs);
    el.iconCompress.classList.toggle("hidden", !isFs);
    el.btnDeepFocus.classList.toggle("active-pin", isFs);
  }

  el.btnTheme.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme(state.theme);
    saveState();
  });

  if (el.btnLang) {
    el.btnLang.addEventListener("click", () => {
      applyLanguage(state.lang === "en" ? "ar" : "en");
      saveState();
    });
  }

  el.tabStudy.addEventListener("click", () => switchPage("study"));
  el.tabWorship.addEventListener("click", () => switchPage("worship"));
  el.tabQuran.addEventListener("click", () => switchPage("quran"));
  if (el.tabStats) el.tabStats.addEventListener("click", () => switchPage("stats"));
  if (el.mobTabStudy) el.mobTabStudy.addEventListener("click", () => switchPage("study"));
  if (el.mobTabWorship) el.mobTabWorship.addEventListener("click", () => switchPage("worship"));
  if (el.mobTabQuran) el.mobTabQuran.addEventListener("click", () => switchPage("quran"));
  if (el.mobTabStats) el.mobTabStats.addEventListener("click", () => switchPage("stats"));

  if (el.mobSubTimer && el.mobSubTodos && el.studyGrid) {
    const btnNotes = $("mob-sub-notes");
    const deskBtnFocus = $("btn-study-view-focus");
    const deskBtnNotes = $("btn-study-view-notes");
    const notesView = $("study-notes-view");

    const setStudySub = (mode) => {
      const isNotes = mode === "notes";
      el.studyGrid.classList.toggle("hidden", isNotes);
      if (notesView) notesView.classList.toggle("hidden", !isNotes);
      if (!isNotes) el.studyGrid.dataset.mobileSub = mode;
      el.mobSubTimer.classList.toggle("active", mode === "timer");
      el.mobSubTodos.classList.toggle("active", mode === "todos");
      if (btnNotes) btnNotes.classList.toggle("active", isNotes);
      if (deskBtnFocus) deskBtnFocus.classList.toggle("active", !isNotes);
      if (deskBtnNotes) deskBtnNotes.classList.toggle("active", isNotes);
      if (isNotes && window.SAKINA_NOTES && typeof window.SAKINA_NOTES.init === "function") {
        window.SAKINA_NOTES.init();
      }
    };

    el.mobSubTimer.addEventListener("click", () => setStudySub("timer"));
    el.mobSubTodos.addEventListener("click", () => setStudySub("todos"));
    if (btnNotes) btnNotes.addEventListener("click", () => setStudySub("notes"));
    if (deskBtnFocus) deskBtnFocus.addEventListener("click", () => setStudySub("timer"));
    if (deskBtnNotes) deskBtnNotes.addEventListener("click", () => setStudySub("notes"));
  }

  if (el.mobSubPrayers && el.mobSubAdhkar && el.worshipGrid) {
    el.mobSubPrayers.addEventListener("click", () => {
      el.worshipGrid.dataset.mobileSub = "prayers";
      el.mobSubPrayers.classList.add("active");
      el.mobSubAdhkar.classList.remove("active");
    });
    el.mobSubAdhkar.addEventListener("click", () => {
      el.worshipGrid.dataset.mobileSub = "adhkar";
      el.mobSubAdhkar.classList.add("active");
      el.mobSubPrayers.classList.remove("active");
    });
  }

  el.btnDeepFocus.addEventListener("click", async () => {
    if (window.sakinaDesktop && typeof window.sakinaDesktop.toggleFullScreen === "function") {
      const isFs = await window.sakinaDesktop.toggleFullScreen();
      syncFullscreenIcon(Boolean(isFs));
    } else if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => syncFullscreenIcon(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => syncFullscreenIcon(false)).catch(() => {});
    }
  });

  document.addEventListener("fullscreenchange", () => {
    syncFullscreenIcon(Boolean(document.fullscreenElement));
  });

  el.btnExitFocus.addEventListener("click", () => {
    document.body.classList.remove("deep-focus");
  });

  let timerEnteredOsFs = false;

  async function setTimerFullscreen(enable, syncOsFs = true) {
    document.body.classList.toggle("timer-fullscreen", enable);
    el.timerFsExpand.classList.toggle("hidden", enable);
    el.timerFsCompress.classList.toggle("hidden", !enable);
    el.labelTimerFs.textContent = enable ? "تصغير" : "تكبير المؤقت";
    el.btnTimerFullscreen.classList.toggle("active-pin", enable);

    if (syncOsFs && window.sakinaDesktop && typeof window.sakinaDesktop.getFullScreen === "function") {
      const currentlyOsFs = await window.sakinaDesktop.getFullScreen();
      if (enable && !currentlyOsFs) {
        timerEnteredOsFs = true;
        await window.sakinaDesktop.toggleFullScreen();
      } else if (!enable && timerEnteredOsFs) {
        timerEnteredOsFs = false;
        if (currentlyOsFs) {
          await window.sakinaDesktop.toggleFullScreen();
        }
      }
    }
  }

  el.btnTimerFullscreen.addEventListener("click", () => {
    const next = !document.body.classList.contains("timer-fullscreen");
    setTimerFullscreen(next, true);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("timer-fullscreen")) {
      setTimerFullscreen(false, true);
    }
  });

  // ---------------------------
  // Gentle Web Audio Bell / Chime
  // ---------------------------
  let audioCtx = null;

  function getAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playBellNote(ctx, freq, startOffset, duration, peakGain = 0.16) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playChime(type) {
    if (!state.alarmEnabled && type !== "test") return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    if (type === "focusEnd") {
      // Soft descending calm chime (session done -> rest)
      playBellNote(ctx, 659.25, 0, 1.0, 0.15);
      playBellNote(ctx, 523.25, 0.24, 1.3, 0.14);
    } else {
      // Crisp gentle ascending double chime (break done -> focus)
      playBellNote(ctx, 523.25, 0, 0.7, 0.14);
      playBellNote(ctx, 659.25, 0.2, 0.9, 0.15);
      playBellNote(ctx, 783.99, 0.42, 1.1, 0.13);
    }
  }

  let adhanAudio = null;

  function stopAdhan() {
    if (window.SakinaAndroid && typeof window.SakinaAndroid.stopAdhanNotification === "function") {
      try {
        window.SakinaAndroid.stopAdhanNotification();
      } catch {
        // ignore
      }
    }
    if (adhanAudio) {
      try {
        adhanAudio.pause();
        adhanAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  function playAdhan() {
    if (quranPlaying && typeof quranAudio !== "undefined") {
      try {
        quranAudio.pause();
      } catch {
        // ignore
      }
      quranPlaying = false;
      if (typeof updateQuranUI === "function") updateQuranUI();
    }
    if (window.SakinaAndroid && typeof window.SakinaAndroid.playAdhanNotification === "function") {
      try {
        window.SakinaAndroid.playAdhanNotification();
        return;
      } catch {
        // fallback below
      }
    }
    try {
      if (!adhanAudio) {
        adhanAudio = new Audio("adhan.mp3");
      }
      adhanAudio.currentTime = 0;
      adhanAudio.volume = 0.85;
      adhanAudio.play().catch(() => {
        playChime("breakEnd");
      });
    } catch {
      playChime("breakEnd");
    }
  }

  let toastTimeout = null;
  function showToast(title, msg) {
    el.toastTitle.textContent = isEn() ? I18N.translateExact(title) : title;
    el.toastMsg.textContent = isEn() ? I18N.translateExact(msg) : msg;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 7000);
  }

  el.btnToastClose.addEventListener("click", () => {
    el.toast.classList.add("hidden");
    stopAdhan();
  });

  function sendBrowserNotification(title, body) {
    const outTitle = isEn() ? I18N.translateExact(title) : title;
    const outBody = isEn() ? I18N.translateExact(body) : body;
    if (window.sakinaDesktop && typeof window.sakinaDesktop.showNotification === "function") {
      window.sakinaDesktop.showNotification(outTitle, outBody);
      return;
    }
    if (window.SakinaAndroid && typeof window.SakinaAndroid.showNotification === "function") {
      window.SakinaAndroid.showNotification(outTitle, outBody);
      return;
    }
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification(outTitle, { body: outBody });
    }
  }

  // ---------------------------
  // Study / Break Timer
  // ---------------------------
  const timer = {
    mode: "focus", // "focus" | "flow" | "break"
    running: false,
    totalSeconds: state.focusMins * 60,
    remainingSeconds: state.focusMins * 60,
    elapsedSeconds: 0,
    startTime: null,
    endTime: null,
    intervalId: null
  };

  function formatMMSS(sec) {
    const s = Math.max(0, Math.round(sec));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  const BREAK_DHIKR_HINTS = [
    "استغفر الله العظيم (33) • أرح عينيك واشرب ماء",
    "سبحان الله وبحمده • تنفّس بهدوء",
    "اللهم صلِّ وسلم على نبينا محمد • تحرك قليلاً"
  ];

  function renderTimer() {
    const isBreak = timer.mode === "break";
    const isFlow = timer.mode === "flow";
    const displaySecs = isFlow ? timer.elapsedSeconds : timer.remainingSeconds;
    const formatted = formatMMSS(displaySecs);
    el.timerDisplay.textContent = formatted;

    el.timerCard.classList.toggle("is-break", isBreak);
    el.modeFocus.classList.toggle("active", timer.mode === "focus");
    if (el.modeFlow) el.modeFlow.classList.toggle("active", isFlow);
    el.modeBreak.classList.toggle("active", isBreak);

    el.timerStateLabel.textContent = isBreak
      ? tr("وقت الراحة", "Break Time")
      : (isFlow ? tr("استرسال مفتوح", "Open Flowtime") : tr("جلسة مذاكرة", "Focus Session"));
    if (!timer.running) {
      if (isFlow) {
        const minM = state.flowMinMins || 20;
        el.timerSubHint.textContent = tr(`الحد الأدنى لفك القفل: ${minM} دقيقة`, `Minimum lock: ${minM} min`);
      } else {
        el.timerSubHint.textContent = isBreak
          ? tr("استرخِ قليلاً وأرح عينيك", "Relax & rest your eyes")
          : tr("استعن بالله وابدأ", "Seek Allah's help & begin");
      }
    } else if (isFlow) {
      const minSecs = (state.flowMinMins || 20) * 60;
      if (focusSessionLocked && timer.elapsedSeconds < minSecs) {
        const remMins = Math.ceil((minSecs - timer.elapsedSeconds) / 60);
        el.timerSubHint.textContent = tr(
          `وضع الاسترسال • متبقي ${remMins} د لإمكانية الإنهاء`,
          `Flowtime • ${remMins}m left to unlock`
        );
      } else {
        el.timerSubHint.textContent = tr("في وضع الاسترسال — اضغط إنهاء عند الاكتفاء", "In Flowtime — tap Finish when done");
      }
    } else {
      const breakHintsEn = [
        "Istighfar (33x) • Rest your eyes & drink water",
        "SubhanAllah wa bihamdihi • Breathe calmly",
        "Send Salawat upon the Prophet ﷺ • Stretch a little"
      ];
      el.timerSubHint.textContent = isBreak
        ? (isEn() ? breakHintsEn[state.cycleCount % breakHintsEn.length] : BREAK_DHIKR_HINTS[state.cycleCount % BREAK_DHIKR_HINTS.length])
        : (state.pinnedTask ? `${tr("هدفك", "Goal")}: ${state.pinnedTask}` : tr("اللهم بارك في هذا الوقت", "May Allah bless this time"));
    }

    el.iconPlay.classList.toggle("hidden", timer.running);
    el.iconPause.classList.toggle("hidden", !timer.running);
    if (isFlow && timer.running) {
      el.labelStartBtn.textContent = tr("إنهاء الجلسة", "Finish");
    } else {
      el.labelStartBtn.textContent = timer.running ? tr("إيقاف مؤقت", "Pause") : tr("ابدأ", "Start");
    }

    el.timerStateLabel.textContent = isBreak ? "وقت الراحة" : (isFlow ? "استرسال مفتوح" : "جلسة مذاكرة");
    if (!timer.running) {
      if (isFlow) {
        el.timerSubHint.textContent = `الحد الأدنى لفك القفل: ${state.flowMinMins || 20} دقيقة`;
      } else {
        el.timerSubHint.textContent = isBreak ? "استرخِ قليلاً وأرح عينيك" : "استعن بالله وابدأ";
      }
    } else if (isFlow) {
      const minSecs = (state.flowMinMins || 20) * 60;
      if (focusSessionLocked && timer.elapsedSeconds < minSecs) {
        const remMins = Math.ceil((minSecs - timer.elapsedSeconds) / 60);
        el.timerSubHint.textContent = `وضع الاسترسال • متبقي ${remMins} د لإمكانية الإنهاء`;
      } else {
        el.timerSubHint.textContent = "في وضع الاسترسال — اضغط إنهاء عند الاكتفاء";
      }
    } else {
      el.timerSubHint.textContent = isBreak
        ? BREAK_DHIKR_HINTS[state.sessionsCompleted % BREAK_DHIKR_HINTS.length]
        : "في وضع التركيز الآن";
    }

    const ratio = isFlow
      ? Math.min(1, timer.elapsedSeconds / Math.max(60, (state.flowMinMins || 20) * 60))
      : (timer.totalSeconds > 0 ? timer.remainingSeconds / timer.totalSeconds : 1);
    el.ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    el.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));

    el.iconPlay.classList.toggle("hidden", timer.running);
    el.iconPause.classList.toggle("hidden", !timer.running);
    if (isFlow) {
      el.labelStartBtn.textContent = timer.running ? "إنهاء وحفظ" : "ابدأ الاسترسال";
    } else {
      el.labelStartBtn.textContent = timer.running
        ? "إيقاف مؤقت"
        : (timer.remainingSeconds < timer.totalSeconds ? "متابعة" : "ابدأ الجلسة");
    }

    if (timer.running) {
      document.title = `${formatted} • ${isBreak ? "راحة" : "مذاكرة"} | سكينة`;
      if (focusSessionLocked && hasAndroidBridge() && typeof window.SakinaAndroid.updateRemainingTime === "function") {
        window.SakinaAndroid.updateRemainingTime(formatted);
      }
    } else {
      document.title = "سكينة | تركيز وذكر";
    }
  }

  function renderCycleDots() {
    if (!el.cycleDots) return;
    el.cycleDots.innerHTML = "";
    const count = state.cycleCount || 0;
    for (let i = 0; i < 4; i++) {
      const dot = document.createElement("span");
      dot.className = `cycle-dot${i < count ? " filled" : ""}`;
      el.cycleDots.appendChild(dot);
    }
  }

  function setTimerMode(mode, autoStart = false, useLongBreak = false) {
    if (focusSessionLocked && mode === "break") return;
    stopTimerInterval();
    timer.mode = mode;
    timer.running = false;
    timer.elapsedSeconds = 0;
    if (!focusSessionLocked) {
      stopDesktopBlocker();
    }
    const mins = mode === "focus"
      ? state.focusMins
      : (mode === "flow" ? (state.flowMinMins || 20) : (useLongBreak ? (state.longBreakMins || 15) : state.breakMins));
    timer.totalSeconds = mins * 60;
    timer.remainingSeconds = timer.totalSeconds;
    renderTimer();
    renderCycleDots();
    if (autoStart) startTimer();
  }

  function stopTimerInterval() {
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
  }

  const BREAK_GENTLE_TIPS = [
    "أرح عينيك دقيقة • سبحان الله وبحمده",
    "اشرب رشفة ماء بهدوء • الحمد لله",
    "تنفّس بعمق وأرح كتفيك • لا إله إلا الله",
    "قم وتحرّك قليلاً • أستغفر الله العظيم"
  ];

  function onTimerComplete() {
    stopTimerInterval();
    timer.running = false;
    const finishedMode = timer.mode;
    const hasBlockerTargets = (state.blockedApps.length + (state.blockedSites ? state.blockedSites.length : 0)) > 0;
    const hasCycleLock =
      (hasDesktopBlocker() && state.blockerEnabled && hasBlockerTargets) ||
      (hasAndroidBridge() && getAndroidLockMode() !== "none");
    const shouldAutoNext = state.autoNext || hasCycleLock;

    if (finishedMode === "focus") {
      setFocusSessionLocked(false);
      stopDesktopBlocker();
      stopAndroidLock();
      state.sessionsCompleted += 1;
      state.cycleCount = ((state.cycleCount || 0) + 1) % 4;
      const isLongBreak = state.cycleCount === 0;
      const gentleTip = BREAK_GENTLE_TIPS[Math.floor(Math.random() * BREAK_GENTLE_TIPS.length)];
      recordWeeklyMetric("focusMins", state.focusMins);
      saveState();
      updateDailySummary();
      renderCycleDots();
      playChime("focusEnd");
      showToast(
        isLongBreak ? "أحسنت! أتممت 4 جلسات" : "انتهت جلسة المذاكرة",
        isLongBreak
          ? `${gentleTip} — استراحة طويلة (${state.longBreakMins || 15} د).`
          : `${gentleTip} — تم فك الحظر خلال الراحة.`
      );
      sendBrowserNotification("انتهت جلسة المذاكرة", `${gentleTip}`);
      setTimerMode("break", shouldAutoNext, isLongBreak);
    } else {
      playChime("breakEnd");
      showToast("انتهى وقت الراحة", "بدأت جلسة جديدة وتم تفعيل الحظر.");
      sendBrowserNotification("انتهى وقت الراحة", "بدأت جلسة مذاكرة جديدة.");
      setTimerMode("focus", shouldAutoNext, false);
    }
  }

  function finishFlowSession() {
    const minSecs = (state.flowMinMins || 20) * 60;
    if (focusSessionLocked && timer.elapsedSeconds < minSecs) {
      const remMins = Math.ceil((minSecs - timer.elapsedSeconds) / 60);
      showToast("الجلسة مقفولة", `متبقي ${remMins} دقيقة للوصول للحد الأدنى للاسترسال.`);
      return;
    }
    stopTimerInterval();
    timer.running = false;
    const minsDone = Math.max(1, Math.round(timer.elapsedSeconds / 60));
    setFocusSessionLocked(false);
    stopDesktopBlocker();
    stopAndroidLock();
    state.sessionsCompleted += 1;
    recordWeeklyMetric("focusMins", minsDone);
    saveState();
    updateDailySummary();
    playChime("focusEnd");
    showToast("أحسنت! تم حفظ جلسة الاسترسال", `بارك الله فيك — ركزت لمدة ${minsDone} دقيقة.`);
    setTimerMode("flow", false);
  }

  function startTimer() {
    if (timer.running) return;
    getAudioCtx();
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    timer.running = true;
    const isStudyMode = timer.mode === "focus" || timer.mode === "flow";
    const hasBlockerTargets = (state.blockedApps.length + (state.blockedSites ? state.blockedSites.length : 0)) > 0;
    if (isStudyMode && hasDesktopBlocker() && state.blockerEnabled && hasBlockerTargets) {
      setFocusSessionLocked(true);
      startDesktopBlocker();
    }
    if (isStudyMode && hasAndroidBridge() && getAndroidLockMode() !== "none") {
      setFocusSessionLocked(true);
      startAndroidLock();
    }

    if (timer.mode === "flow") {
      timer.startTime = Date.now() - timer.elapsedSeconds * 1000;
      renderTimer();
      timer.intervalId = setInterval(() => {
        const secs = Math.floor((Date.now() - timer.startTime) / 1000);
        if (secs !== timer.elapsedSeconds) {
          timer.elapsedSeconds = secs;
          renderTimer();
        }
      }, 250);
      return;
    }

    timer.endTime = Date.now() + timer.remainingSeconds * 1000;
    renderTimer();

    timer.intervalId = setInterval(() => {
      const diff = Math.ceil((timer.endTime - Date.now()) / 1000);
      if (diff <= 0) {
        timer.remainingSeconds = 0;
        renderTimer();
        onTimerComplete();
      } else if (diff !== timer.remainingSeconds) {
        timer.remainingSeconds = diff;
        renderTimer();
      }
    }, 250);
  }

  function pauseTimer() {
    if (!timer.running) return;
    if (timer.mode === "flow") {
      finishFlowSession();
      return;
    }
    timer.remainingSeconds = Math.max(0, Math.ceil((timer.endTime - Date.now()) / 1000));
    timer.running = false;
    stopTimerInterval();
    // Do NOT lift blocker when pausing a focus session; only break/completion unlocks apps
    if (!focusSessionLocked) {
      stopDesktopBlocker();
    }
    renderTimer();
  }

  el.btnTimerStart.addEventListener("click", () => {
    if (timer.running) pauseTimer();
    else startTimer();
  });

  el.btnTimerReset.addEventListener("click", () => {
    if (focusSessionLocked) {
      showToast("الجلسة مقفولة", "يجب إتمام جلسة المذاكرة حتى النهاية لفك حظر التطبيقات.");
      return;
    }
    setTimerMode(timer.mode, false);
  });

  el.btnTimerSkip.addEventListener("click", () => {
    if (focusSessionLocked) {
      showToast("الجلسة مقفولة", "لا يمكن تخطي الجلسة قبل انتهاء المؤقت.");
      return;
    }
    setTimerMode(timer.mode === "focus" ? "break" : "focus", false);
  });

  el.modeFocus.addEventListener("click", () => {
    if (!focusSessionLocked) setTimerMode("focus", false);
  });
  if (el.modeFlow) {
    el.modeFlow.addEventListener("click", () => {
      if (focusSessionLocked) {
        showToast("الجلسة مقفولة", "لا يمكن تغيير الوضع قبل انتهاء الجلسة.");
        return;
      }
      setTimerMode("flow", false);
    });
  }
  el.modeBreak.addEventListener("click", () => {
    if (focusSessionLocked) {
      showToast("الجلسة مقفولة", "لا يمكن الانتقال للراحة قبل انتهاء جلسة المذاكرة.");
      return;
    }
    setTimerMode("break", false);
  });

  // Settings Panel
  el.btnToggleSettings.addEventListener("click", () => {
    const hidden = el.timerSettings.classList.toggle("hidden");
    el.btnToggleSettings.setAttribute("aria-expanded", String(!hidden));
  });

  function applyDurationInputs() {
    const f = Math.min(180, Math.max(1, parseInt(el.inputFocusMins.value, 10) || 25));
    const b = Math.min(60, Math.max(1, parseInt(el.inputBreakMins.value, 10) || 5));
    const lb = Math.min(60, Math.max(5, parseInt(el.inputLongBreakMins.value, 10) || 15));
    const fm = Math.min(180, Math.max(5, parseInt(el.inputFlowMinMins.value, 10) || 20));
    state.focusMins = f;
    state.breakMins = b;
    state.longBreakMins = lb;
    state.flowMinMins = fm;
    el.inputFocusMins.value = f;
    el.inputBreakMins.value = b;
    el.inputLongBreakMins.value = lb;
    el.inputFlowMinMins.value = fm;
    saveState();
    if (!timer.running && !focusSessionLocked) {
      setTimerMode(timer.mode, false);
    }
  }

  el.inputFocusMins.addEventListener("change", applyDurationInputs);
  el.inputBreakMins.addEventListener("change", applyDurationInputs);
  el.inputLongBreakMins.addEventListener("change", applyDurationInputs);
  if (el.inputFlowMinMins) el.inputFlowMinMins.addEventListener("change", applyDurationInputs);

  document.querySelectorAll(".preset-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      el.inputFocusMins.value = btn.dataset.focus;
      el.inputBreakMins.value = btn.dataset.break;
      applyDurationInputs();
    });
  });

  el.toggleAlarm.addEventListener("change", () => {
    state.alarmEnabled = el.toggleAlarm.checked;
    saveState();
  });

  el.toggleAutoNext.addEventListener("change", () => {
    state.autoNext = el.toggleAutoNext.checked;
    saveState();
  });

  el.btnTestAlarm.addEventListener("click", () => {
    playChime("test");
  });

  // ---------------------------
  // Optional Quran Audio Player
  // ---------------------------
  const quranAudio = new Audio();
  quranAudio.preload = "auto";
  let quranPlaying = false;
  let quranHasError = false;
  let quranIsOffline = false;
  let quranDownloading = false;
  let usingFallbackUrl = false;
  let surahsList = [...window.APP_DATA.popularSurahs];

  async function refreshOfflineStatus() {
    if (!window.sakinaDesktop || typeof window.sakinaDesktop.getLocalAudio !== "function") {
      quranIsOffline = false;
      return;
    }
    try {
      const res = await window.sakinaDesktop.getLocalAudio(state.reciter, state.surah);
      quranIsOffline = Boolean(res && res.exists);
      if (el.btnDownloadSurah) {
        el.btnDownloadSurah.classList.remove("hidden");
        el.btnDownloadSurah.disabled = quranDownloading;
        el.btnDownloadSurah.classList.toggle("is-saved", quranIsOffline);
        if (quranDownloading) {
          el.btnDownloadSurah.textContent = "جاري الحفظ...";
        } else if (quranIsOffline) {
          const mb = res.sizeBytes ? ` (${(res.sizeBytes / (1024 * 1024)).toFixed(1)} MB)` : "";
          el.btnDownloadSurah.textContent = `محفوظة ✓${mb}`;
        } else {
          el.btnDownloadSurah.textContent = "حفظ بدون نت";
        }
      }
    } catch {
      quranIsOffline = false;
    }
  }

  function populateSurahSelect() {
    el.selectSurah.innerHTML = "";
    el.mushafSurahSelect.innerHTML = "";
    surahsList.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = String(s.number);
      opt.textContent = `${s.number}. سورة ${s.name}`;
      el.selectSurah.appendChild(opt);

      const mOpt = opt.cloneNode(true);
      el.mushafSurahSelect.appendChild(mOpt);
    });
    el.selectSurah.value = String(state.surah);
    el.mushafSurahSelect.value = String(state.mushafSurah);
    highlightQuickSurah();
    highlightMushafQuickChips();
  }

  async function loadAllSurahs() {
    populateSurahSelect();
    try {
      const res = await fetch("https://api.alquran.cloud/v1/surah");
      if (!res.ok) return;
      const json = await res.json();
      if (json && Array.isArray(json.data) && json.data.length === 114) {
        surahsList = json.data.map((s) => ({
          number: s.number,
          name: s.name.replace(/^سُورَةُ\s+/, "").replace(/^سورة\s+/, "")
        }));
        populateSurahSelect();
      }
    } catch {
      // Keep popularSurahs fallback offline
    }
  }

  function highlightQuickSurah() {
    document.querySelectorAll(".surah-chip").forEach((chip) => {
      chip.classList.toggle("active", Number(chip.dataset.surah) === Number(state.surah));
    });
  }

  function getSelectedSurahName() {
    const found = surahsList.find((s) => Number(s.number) === Number(state.surah));
    return found ? found.name : `سورة رقم ${state.surah}`;
  }

  function normalizeArabicSearch(str) {
    return String(str || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .trim()
      .toLowerCase();
  }

  function getReciterObj(key) {
    const map = (window.APP_DATA && window.APP_DATA.reciters) || {};
    if (key && map[key]) return { key, obj: map[key] };
    return { key: "alafasy", obj: map.alafasy || Object.values(map)[0] };
  }

  function renderReciterOptions(filterQuery = "") {
    if (!el.reciterList) return;
    const map = (window.APP_DATA && window.APP_DATA.reciters) || {};
    const q = normalizeArabicSearch(filterQuery);
    const entries = Object.entries(map).filter(([, item]) => {
      if (!q) return true;
      return normalizeArabicSearch(item.name).includes(q);
    });
    el.reciterList.innerHTML = "";
    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "reciter-empty";
      empty.textContent = "لا يوجد قارئ مطابق";
      el.reciterList.appendChild(empty);
      return;
    }
    const { key: activeKey } = getReciterObj(state.reciter);
    entries.forEach(([key, item]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `reciter-option${key === activeKey ? " active" : ""}`;
      const displayName = (isEn() && I18N.RECITER_NAMES_EN && I18N.RECITER_NAMES_EN[key]) ? I18N.RECITER_NAMES_EN[key] : item.name;
      btn.textContent = displayName;
      if (key === activeKey) {
        const chk = document.createElement("span");
        chk.textContent = "✓";
        btn.appendChild(chk);
      }
      btn.addEventListener("click", () => {
        closeReciterDropdown();
        selectReciter(key);
      });
      el.reciterList.appendChild(btn);
    });
  }

  function closeReciterDropdown() {
    if (!el.reciterDropdown || !el.btnReciterPicker) return;
    el.reciterDropdown.classList.add("hidden");
    el.btnReciterPicker.setAttribute("aria-expanded", "false");
  }

  async function selectReciter(reciterKey) {
    const { key } = getReciterObj(reciterKey);
    state.reciter = key;
    saveState();
    await refreshOfflineStatus();
    updateQuranUI();
    renderReciterOptions(el.reciterSearchInput ? el.reciterSearchInput.value : "");
    if (quranPlaying) {
      loadAndPlayQuran(true);
    } else {
      quranAudio.removeAttribute("src");
    }
  }

  function updateQuranUI() {
    el.btnQuranToggle.classList.toggle("playing", quranPlaying);
    el.quranIconPlay.classList.toggle("hidden", quranPlaying);
    el.quranIconPause.classList.toggle("hidden", !quranPlaying);
    el.quranBtnLabel.textContent = quranPlaying ? tr("إيقاف", "Pause") : tr("تشغيل", "Play");

    const { key: activeKey, obj: reciterObj } = getReciterObj(state.reciter);
    if (state.reciter !== activeKey) state.reciter = activeKey;
    const reciterName = (isEn() && I18N.RECITER_NAMES_EN && I18N.RECITER_NAMES_EN[activeKey])
      ? I18N.RECITER_NAMES_EN[activeKey]
      : (reciterObj ? reciterObj.name : "مشاري راشد العفاسي");
    if (el.reciterCurrentName) {
      el.reciterCurrentName.textContent = reciterName;
    }

    if (quranPlaying) {
      const modeNote = quranIsOffline ? tr(" (بدون نت)", " (Offline)") : "";
      el.quranStatusText.textContent = tr(
        `جاري الاستماع: سورة ${getSelectedSurahName()} — ${reciterName}${modeNote}`,
        `Playing: ${getSelectedSurahName()} — ${reciterName}${modeNote}`
      );
      el.quranProgressWrap.classList.remove("hidden");
    } else if (quranIsOffline) {
      el.quranStatusText.textContent = tr(
        `سورة ${getSelectedSurahName()} محفوظة وتعمل بدون إنترنت`,
        `${getSelectedSurahName()} saved for offline listening`
      );
    } else {
      el.quranStatusText.textContent = tr(
        "متوقف — اختر القارئ والسورة إذا أردت التشغيل",
        "Stopped — pick a reciter and Surah to listen"
      );
    }
  }

  async function loadAndPlayQuran(forceReload = true) {
    const { obj: reciterObj } = getReciterObj(state.reciter);
    quranHasError = false;
    el.quranStatusText.textContent = "جاري تحميل التلاوة...";

    if (forceReload) {
      usingFallbackUrl = false;
      let localUrl = null;
      if (window.sakinaDesktop && typeof window.sakinaDesktop.getLocalAudio === "function") {
        try {
          const local = await window.sakinaDesktop.getLocalAudio(state.reciter, state.surah);
          if (local && local.exists) {
            localUrl = local.fileUrl;
            quranIsOffline = true;
          } else {
            quranIsOffline = false;
          }
        } catch {
          quranIsOffline = false;
        }
      }
      quranAudio.src = localUrl || reciterObj.getPrimaryUrl(state.surah);
    }

    quranAudio.volume = state.quranVolume / 100;
    quranAudio.loop = state.quranLoop;

    try {
      await quranAudio.play();
      quranPlaying = true;
      updateQuranUI();
    } catch {
      if (!usingFallbackUrl && !quranIsOffline) {
        usingFallbackUrl = true;
        quranAudio.src = reciterObj.getFallbackUrl(state.surah);
        try {
          await quranAudio.play();
          quranPlaying = true;
          updateQuranUI();
        } catch {
          quranPlaying = false;
          quranHasError = true;
          quranAudio.removeAttribute("src");
          updateQuranUI();
          el.quranStatusText.textContent = "تعذر تشغيل الصوت — تأكد من الإنترنت أو احفظ السورة بدون نت";
        }
      } else {
        quranPlaying = false;
        quranHasError = true;
        quranAudio.removeAttribute("src");
        updateQuranUI();
        el.quranStatusText.textContent = "تعذر تشغيل الصوت — تأكد من الإنترنت أو احفظ السورة بدون نت";
      }
    }
  }

  if (el.btnQuranExpand && el.quranCard) {
    el.btnQuranExpand.addEventListener("click", () => {
      const expanded = el.quranCard.classList.toggle("is-expanded");
      el.btnQuranExpand.setAttribute("aria-expanded", String(expanded));
    });
  }

  el.btnQuranToggle.addEventListener("click", () => {
    if (quranPlaying) {
      quranAudio.pause();
      quranPlaying = false;
      updateQuranUI();
    } else {
      const needsLoad = !quranAudio.src || quranHasError;
      loadAndPlayQuran(needsLoad);
    }
  });

  if (el.btnReciterPicker && el.reciterDropdown) {
    el.btnReciterPicker.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = el.reciterDropdown.classList.contains("hidden");
      if (willOpen) {
        if (el.reciterSearchInput) el.reciterSearchInput.value = "";
        renderReciterOptions("");
        el.reciterDropdown.classList.remove("hidden");
        el.btnReciterPicker.setAttribute("aria-expanded", "true");
        if (el.reciterSearchInput) {
          setTimeout(() => el.reciterSearchInput.focus(), 10);
        }
      } else {
        closeReciterDropdown();
      }
    });

    el.reciterDropdown.addEventListener("click", (e) => e.stopPropagation());

    if (el.reciterSearchInput) {
      el.reciterSearchInput.addEventListener("input", () => {
        renderReciterOptions(el.reciterSearchInput.value);
      });
      el.reciterSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeReciterDropdown();
      });
    }

    document.addEventListener("click", (e) => {
      if (el.reciterPicker && !el.reciterPicker.contains(e.target)) {
        closeReciterDropdown();
      }
    });
  }

  async function selectSurah(surahNum) {
    state.surah = Number(surahNum);
    el.selectSurah.value = String(state.surah);
    saveState();
    highlightQuickSurah();
    await refreshOfflineStatus();
    if (quranPlaying) {
      loadAndPlayQuran(true);
    } else {
      quranAudio.removeAttribute("src");
      updateQuranUI();
    }
  }

  if (el.btnDownloadSurah) {
    el.btnDownloadSurah.addEventListener("click", async () => {
      if (quranDownloading || !window.sakinaDesktop || typeof window.sakinaDesktop.downloadSurah !== "function") {
        return;
      }
      if (quranIsOffline) {
        showToast("السورة محفوظة بالفعل", `سورة ${getSelectedSurahName()} جاهزة وتعمل بدون إنترنت.`);
        return;
      }
      quranDownloading = true;
      await refreshOfflineStatus();
      const { obj: reciterObj } = getReciterObj(state.reciter);
      const urls = [
        reciterObj.getPrimaryUrl(state.surah),
        reciterObj.getFallbackUrl(state.surah)
      ];
      const res = await window.sakinaDesktop.downloadSurah(state.reciter, state.surah, urls);
      quranDownloading = false;
      await refreshOfflineStatus();
      updateQuranUI();
      if (res && res.ok) {
        const mb = (res.sizeBytes / (1024 * 1024)).toFixed(1);
        showToast("تم حفظ السورة بدون نت", `سورة ${getSelectedSurahName()} (${mb} MB) جاهزة للاستماع في أي وقت.`);
      } else {
        showToast("تعذر التحميل", "تأكد من اتصال الإنترنت وحاول مرة أخرى.");
      }
    });
  }

  el.selectSurah.addEventListener("change", () => {
    selectSurah(el.selectSurah.value);
  });

  document.querySelectorAll(".surah-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectSurah(chip.dataset.surah);
    });
  });

  el.toggleQuranLoop.addEventListener("change", () => {
    state.quranLoop = el.toggleQuranLoop.checked;
    quranAudio.loop = state.quranLoop;
    saveState();
  });

  if (el.toggleQuranAutoNext) {
    el.toggleQuranAutoNext.addEventListener("change", () => {
      state.quranAutoNext = el.toggleQuranAutoNext.checked;
      saveState();
    });
  }

  el.quranVolume.addEventListener("input", () => {
    state.quranVolume = Number(el.quranVolume.value);
    quranAudio.volume = state.quranVolume / 100;
    saveState();
  });

  quranAudio.addEventListener("timeupdate", () => {
    if (!quranAudio.duration || Number.isNaN(quranAudio.duration)) return;
    el.quranCurrentTime.textContent = formatMMSS(quranAudio.currentTime);
    el.quranDuration.textContent = formatMMSS(quranAudio.duration);
    el.quranSeek.value = String(Math.floor((quranAudio.currentTime / quranAudio.duration) * 100));
  });

  el.quranSeek.addEventListener("input", () => {
    if (!quranAudio.duration || Number.isNaN(quranAudio.duration)) return;
    quranAudio.currentTime = (Number(el.quranSeek.value) / 100) * quranAudio.duration;
  });

  quranAudio.addEventListener("ended", () => {
    if (state.quranLoop) return;
    if (state.quranAutoNext !== false) {
      const nextNum = Number(state.surah) >= 114 ? 1 : Number(state.surah) + 1;
      selectSurah(nextNum);
      return;
    }
    quranPlaying = false;
    updateQuranUI();
  });

  quranAudio.addEventListener("error", () => {
    if (!usingFallbackUrl && quranPlaying) {
      usingFallbackUrl = true;
      const { obj: reciterObj } = getReciterObj(state.reciter);
      quranAudio.src = reciterObj.getFallbackUrl(state.surah);
      quranAudio.play().catch(() => {
        quranPlaying = false;
        updateQuranUI();
      });
    }
  });

  // ---------------------------
  // To-Do List (Main Tasks + Subtasks + Pin Focus)
  // ---------------------------
  let expandedSubFormId = null;

  function renderPinnedTask() {
    if (!el.pinnedTaskPill) return;
    const pt = state.pinnedTask;
    if (!pt) {
      el.pinnedTaskPill.classList.add("hidden");
      return;
    }
    el.pinnedTaskText.textContent = `هدفي الآن: ${pt.text}`;
    el.pinnedTaskPill.classList.remove("hidden");
  }

  function completeTodoOrSubtask(todoId, subId = null) {
    const todo = state.todos.find((t) => t.id === todoId);
    if (!todo) return;

    if (subId && Array.isArray(todo.subtasks)) {
      const sub = todo.subtasks.find((s) => s.id === subId);
      todo.subtasks = todo.subtasks.filter((s) => s.id !== subId);
      if (state.pinnedTask && state.pinnedTask.subId === subId) {
        state.pinnedTask = null;
      }
      if (todo.subtasks.length === 0) {
        const mainText = todo.text;
        state.todos = state.todos.filter((t) => t.id !== todoId);
        if (state.pinnedTask && state.pinnedTask.id === todoId) state.pinnedTask = null;
        showToast("مبارك! أنجزت المهمة كاملة", `أتممت «${mainText}» بكل تفاصيلها.`);
      } else if (sub) {
        showToast("أحسنت!", `تم إنجاز: ${sub.text}`);
      }
      recordWeeklyMetric("todosDone", 1);
    } else {
      const mainText = todo.text;
      state.todos = state.todos.filter((t) => t.id !== todoId);
      if (state.pinnedTask && state.pinnedTask.id === todoId) {
        state.pinnedTask = null;
      }
      recordWeeklyMetric("todosDone", 1);
      showToast("مبارك! أنجزت المهمة", `أحسنت — أتممت: ${mainText}`);
    }

    saveState();
    renderPinnedTask();
    renderTodos();
  }

  function renderTodos() {
    el.todoList.innerHTML = "";
    const total = state.todos.length;
    const totalSubCount = state.todos.reduce((acc, t) => acc + (Array.isArray(t.subtasks) ? t.subtasks.length : 0), 0);

    el.todoEmpty.classList.toggle("hidden", total > 0);
    el.btnClearDone.classList.add("hidden");
    const hasAnySubtasks = state.todos.some((t) => Array.isArray(t.subtasks) && t.subtasks.length > 0);
    if (el.btnToggleCollapseAll) {
      el.btnToggleCollapseAll.classList.toggle("hidden", !hasAnySubtasks);
      if (hasAnySubtasks) {
        const allCollapsed = state.todos
          .filter((t) => Array.isArray(t.subtasks) && t.subtasks.length > 0)
          .every((t) => Boolean(t.collapsed));
        el.btnToggleCollapseAll.textContent = allCollapsed ? "فتح الكل" : "طيّ الكل";
      }
    }

    if (el.mobTodosBadge) {
      el.mobTodosBadge.textContent = String(total);
      el.mobTodosBadge.classList.toggle("hidden", total === 0);
    }
    if (total === 0) {
      el.todoCounter.textContent = "لا توجد مهام متبقية";
    } else if (totalSubCount > 0) {
      el.todoCounter.textContent = `متبقي ${total} مهام رئيسية (${totalSubCount} فرعية)`;
    } else {
      el.todoCounter.textContent = `متبقي ${total} من المهام`;
    }

    state.todos.forEach((todo) => {
      if (!Array.isArray(todo.subtasks)) todo.subtasks = [];

      const li = document.createElement("li");
      li.className = "todo-group";

      const mainRow = document.createElement("div");
      mainRow.className = "todo-main-row";

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "todo-check";
      checkBtn.setAttribute("aria-label", "تحديد المهمة كمكتملة");
      checkBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      checkBtn.addEventListener("click", () => completeTodoOrSubtask(todo.id, null));

      const span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = todo.text;

      const collapseBtn = document.createElement("button");
      collapseBtn.type = "button";
      collapseBtn.className = `todo-collapse-btn${todo.collapsed ? " is-collapsed" : ""}`;
      collapseBtn.title = todo.collapsed ? "إظهار المهام الفرعية" : "تصغير القائمة الفرعية";
      collapseBtn.setAttribute("aria-expanded", String(!todo.collapsed));
      collapseBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
      if (todo.subtasks.length === 0) collapseBtn.classList.add("hidden");
      collapseBtn.addEventListener("click", () => {
        todo.collapsed = !todo.collapsed;
        saveState();
        renderTodos();
      });

      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      const isPinned = state.pinnedTask && state.pinnedTask.id === todo.id && !state.pinnedTask.subId;
      pinBtn.className = `todo-pin-btn${isPinned ? " pinned" : ""}`;
      pinBtn.title = "التركيز على هذه المهمة تحت المؤقت";
      pinBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>';
      pinBtn.addEventListener("click", () => {
        state.pinnedTask = isPinned ? null : { id: todo.id, subId: null, text: todo.text };
        saveState();
        renderPinnedTask();
        renderTodos();
      });

      const subToggle = document.createElement("button");
      subToggle.type = "button";
      subToggle.className = "todo-sub-toggle";
      subToggle.title = "إضافة مهام فرعية داخل هذه المهمة";
      subToggle.textContent = "+ فرعية";
      subToggle.addEventListener("click", () => {
        expandedSubFormId = expandedSubFormId === todo.id ? null : todo.id;
        renderTodos();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "todo-del";
      delBtn.setAttribute("aria-label", "حذف المهمة");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        if (todo.subtasks.length > 0 && !confirm(`حذف «${todo.text}» مع ${todo.subtasks.length} مهام فرعية بداخلها؟`)) {
          return;
        }
        state.todos = state.todos.filter((t) => t.id !== todo.id);
        if (state.pinnedTask && state.pinnedTask.id === todo.id) state.pinnedTask = null;
        saveState();
        renderPinnedTask();
        renderTodos();
      });

      mainRow.append(checkBtn, span);
      if (todo.subtasks.length > 0 && todo.collapsed) {
        const countBadge = document.createElement("span");
        countBadge.className = "todo-sub-count";
        countBadge.textContent = `${todo.subtasks.length} فرعية`;
        mainRow.appendChild(countBadge);
      }
      mainRow.append(collapseBtn, pinBtn, subToggle, delBtn);
      li.appendChild(mainRow);

      if (todo.subtasks.length > 0 && !todo.collapsed) {
        const subList = document.createElement("div");
        subList.className = "todo-subtasks";
        todo.subtasks.forEach((sub) => {
          const sRow = document.createElement("div");
          sRow.className = "todo-sub-item";

          const sCheck = document.createElement("button");
          sCheck.type = "button";
          sCheck.className = "todo-check";
          sCheck.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
          sCheck.addEventListener("click", () => completeTodoOrSubtask(todo.id, sub.id));

          const sText = document.createElement("span");
          sText.className = "todo-text";
          sText.textContent = sub.text;

          const sPin = document.createElement("button");
          sPin.type = "button";
          const isSubPinned = state.pinnedTask && state.pinnedTask.subId === sub.id;
          sPin.className = `todo-pin-btn${isSubPinned ? " pinned" : ""}`;
          sPin.title = "التركيز على هذه المهمة الفرعية";
          sPin.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>';
          sPin.addEventListener("click", () => {
            state.pinnedTask = isSubPinned ? null : { id: todo.id, subId: sub.id, text: `${todo.text}: ${sub.text}` };
            saveState();
            renderPinnedTask();
            renderTodos();
          });

          const sDel = document.createElement("button");
          sDel.type = "button";
          sDel.className = "todo-del";
          sDel.textContent = "×";
          sDel.addEventListener("click", () => {
            todo.subtasks = todo.subtasks.filter((x) => x.id !== sub.id);
            if (state.pinnedTask && state.pinnedTask.subId === sub.id) state.pinnedTask = null;
            saveState();
            renderPinnedTask();
            renderTodos();
          });

          sRow.append(sCheck, sText, sPin, sDel);
          subList.appendChild(sRow);
        });
        li.appendChild(subList);
      }

      if (expandedSubFormId === todo.id) {
        const subForm = document.createElement("form");
        subForm.className = "todo-sub-form";
        const subInput = document.createElement("input");
        subInput.type = "text";
        subInput.placeholder = "أضف مهمة فرعية...";
        subInput.maxLength = 100;
        const subAddBtn = document.createElement("button");
        subAddBtn.type = "submit";
        subAddBtn.className = "ghost-btn small";
        subAddBtn.textContent = "إضافة";
        const subCloseBtn = document.createElement("button");
        subCloseBtn.type = "button";
        subCloseBtn.className = "todo-del";
        subCloseBtn.title = "إغلاق خانة الإضافة (Esc)";
        subCloseBtn.textContent = "×";
        subCloseBtn.addEventListener("click", () => {
          expandedSubFormId = null;
          renderTodos();
        });
        subInput.addEventListener("keydown", (ev) => {
          if (ev.key === "Escape") {
            expandedSubFormId = null;
            renderTodos();
          }
        });
        subForm.append(subInput, subAddBtn, subCloseBtn);
        subForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const val = subInput.value.trim();
          if (!val) return;
          todo.collapsed = false;
          todo.subtasks.push({
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            text: val
          });
          saveState();
          renderTodos();
        });
        li.appendChild(subForm);
        setTimeout(() => subInput.focus(), 10);
      }

      el.todoList.appendChild(li);
    });
  }

  el.btnPinnedDone.addEventListener("click", () => {
    if (!state.pinnedTask) return;
    completeTodoOrSubtask(state.pinnedTask.id, state.pinnedTask.subId);
  });

  el.btnUnpinTask.addEventListener("click", () => {
    state.pinnedTask = null;
    saveState();
    renderPinnedTask();
    renderTodos();
  });

  if (el.btnToggleCollapseAll) {
    el.btnToggleCollapseAll.addEventListener("click", () => {
      const parents = state.todos.filter((t) => Array.isArray(t.subtasks) && t.subtasks.length > 0);
      if (parents.length === 0) return;
      const allCollapsed = parents.every((t) => Boolean(t.collapsed));
      parents.forEach((t) => {
        t.collapsed = !allCollapsed;
      });
      saveState();
      renderTodos();
    });
  }

  el.btnToggleNote.addEventListener("click", () => {
    const hidden = el.studyNoteWrap.classList.toggle("hidden");
    if (!hidden) el.studyNoteInput.focus();
  });

  el.studyNoteInput.addEventListener("input", () => {
    state.studyNote = el.studyNoteInput.value;
    saveState();
  });

  if (el.tomorrowPriorityInput) {
    el.tomorrowPriorityInput.addEventListener("input", () => {
      state.tomorrowPriority = el.tomorrowPriorityInput.value;
      saveState();
    });
  }

  el.todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = el.todoInput.value.trim();
    if (!text) return;
    state.todos.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text,
      subtasks: []
    });
    el.todoInput.value = "";
    saveState();
    renderTodos();
  });

  el.btnClearDone.addEventListener("click", () => {
    state.todos = state.todos.filter((t) => !t.done);
    saveState();
    renderTodos();
  });

  function renderNiyyahQuote() {
    const quotes = isEn() && I18N.STUDY_REMINDERS_EN && I18N.STUDY_REMINDERS_EN.length
      ? I18N.STUDY_REMINDERS_EN
      : window.APP_DATA.studyReminders;
    const idx = new Date().getDate() % quotes.length;
    el.niyyahQuote.textContent = quotes[idx];
  }

  // ---------------------------
  // Prayer Times & Checklist
  // ---------------------------
  let currentTimings = null;
  let countdownInterval = null;

  function parseTime24ToTodayDate(timeStr) {
    const clean = timeStr.split(" ")[0];
    const [hStr, mStr] = clean.split(":");
    const d = new Date();
    d.setHours(parseInt(hStr, 10), parseInt(mStr, 10), 0, 0);
    return d;
  }

  function formatTime12Arabic(timeStr) {
    const clean = timeStr.split(" ")[0];
    const [hStr, mStr] = clean.split(":");
    let h = parseInt(hStr, 10);
    const period = isEn() ? (h >= 12 ? "PM" : "AM") : (h >= 12 ? "م" : "ص");
    h = h % 12 || 12;
    return `${h}:${mStr} ${period}`;
  }

  function getNextPrayerInfo(timings) {
    if (!timings) return null;
    const now = new Date();
    const candidates = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    for (const key of candidates) {
      const target = parseTime24ToTodayDate(timings[key]);
      if (target > now) {
        const meta = PRAYER_LABELS.find((p) => p.key === key);
        const name = (isEn() && I18N.PRAYER_NAMES_EN && I18N.PRAYER_NAMES_EN[key]) || meta.name;
        return { key, name, target };
      }
    }
    const tomorrowFajr = parseTime24ToTodayDate(timings.Fajr);
    tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
    return { key: "Fajr", name: tr("الفجر", "Fajr"), target: tomorrowFajr };
  }

  function updateNextPrayerCountdown() {
    if (!currentTimings) return;
    const next = getNextPrayerInfo(currentTimings);
    if (!next) return;
    el.nextPrayerName.textContent = next.name;
    const diffSec = Math.max(0, Math.floor((next.target - new Date()) / 1000));
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    const formatted = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    el.nextPrayerCountdown.textContent = formatted;
    if (el.summaryNextPrayerName && el.summaryNextPrayerTime) {
      el.summaryNextPrayerName.textContent = next.name;
      el.summaryNextPrayerTime.textContent = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    }
    if (el.mobNextPrayerName && el.mobNextPrayerTime) {
      el.mobNextPrayerName.textContent = next.name;
      el.mobNextPrayerTime.textContent = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
    }
    checkPrayerArrival(currentTimings);
  }

  function checkPrayerArrival(timings) {
    if (!timings) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const currentHHMM = `${hh}:${mm}`;
    const today = getTodayKey();

    PRAYER_LABELS.filter((p) => p.obligatory).forEach((p) => {
      const t = timings[p.key] ? timings[p.key].split(" ")[0] : "";
      if (!t) return;

      if (state.prePrayerAlertEnabled !== false) {
        const pDate = parseTime24ToTodayDate(t);
        const preDate = new Date(pDate.getTime() - 10 * 60000);
        const preHHMM = `${String(preDate.getHours()).padStart(2, "0")}:${String(preDate.getMinutes()).padStart(2, "0")}`;
        const preKey = `${today}:pre:${p.key}`;
        if (preHHMM === currentHHMM && !state.notifiedPrePrayers[preKey]) {
          state.notifiedPrePrayers[preKey] = true;
          saveState();
          playChime("breakEnd");
          showToast(`اقترب موعد صلاة ${p.name}`, "باقي 10 دقائق على الأذان — استعد للوضوء والصلاة.");
          sendBrowserNotification(`اقترب موعد صلاة ${p.name}`, "باقي 10 دقائق — استعد للوضوء.");
        }
      }

      if (state.prayerAlertEnabled) {
        const notifyKey = `${today}:${p.key}`;
        if (t === currentHHMM && !state.notifiedPrayers[notifyKey]) {
          state.notifiedPrayers[notifyKey] = true;
          saveState();
          playAdhan();
          showToast(`حان الآن موعد صلاة ${p.name}`, "الله أكبر الله أكبر — حيّ على الصلاة (اضغط × لإيقاف الأذان).");
          sendBrowserNotification(`حان وقت صلاة ${p.name}`, "حيّ على الصلاة — بارك الله في وقتك.");
          renderPrayers(currentTimings, el.prayerDateLine.textContent);
        }
      }
    });
  }

  function checkMorningAsrReset() {
    if (!currentTimings || !currentTimings.Asr) return;
    const today = getTodayKey();
    if (state.lastMorningAsrResetDate === today) return;
    const asrTime = parseTime24ToTodayDate(currentTimings.Asr);
    if (new Date() >= asrTime) {
      resetCategoryAdhkar("morning");
      state.lastMorningAsrResetDate = today;
      saveState();
      if (activeAdhkarCategory === "morning") {
        renderAdhkar();
      }
    }
  }

  function getAdhkarRemainingCount(catKey) {
    const items = (window.APP_DATA && window.APP_DATA.adhkarCategories && window.APP_DATA.adhkarCategories[catKey]) || [];
    return items.filter((item) => (state.adhkarCounts[item.id] || 0) < item.target).length;
  }

  function checkAdhkarEndingReminders() {
    const now = new Date();
    const today = getTodayKey();
    if (!state.notifiedAdhkarEnding || typeof state.notifiedAdhkarEnding !== "object") {
      state.notifiedAdhkarEnding = {};
    }

    if (currentTimings && currentTimings.Asr) {
      const asrDate = parseTime24ToTodayDate(currentTimings.Asr);
      const minsBeforeAsr = (asrDate - now) / 60000;
      const mKey = `${today}:morning`;
      const mRem = getAdhkarRemainingCount("morning");
      if (minsBeforeAsr > 0 && minsBeforeAsr <= 10 && mRem > 0 && !state.notifiedAdhkarEnding[mKey]) {
        state.notifiedAdhkarEnding[mKey] = true;
        saveState();
        playChime("breakEnd");
        showToast("تنبيه أذكار الصباح", `تبقّى 10 دقائق على العصر — متبقي لك ${mRem} من أذكار الصباح.`);
        sendBrowserNotification("تنبيه أذكار الصباح", `تبقّى 10 دقائق على العصر — متبقي لك ${mRem} من أذكار الصباح.`);
      }
    }

    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const minsBeforeMidnight = (midnight - now) / 60000;
    const eKey = `${today}:evening`;
    const eRem = getAdhkarRemainingCount("evening");
    if (minsBeforeMidnight > 0 && minsBeforeMidnight <= 10 && eRem > 0 && !state.notifiedAdhkarEnding[eKey]) {
      state.notifiedAdhkarEnding[eKey] = true;
      saveState();
      playChime("breakEnd");
      showToast("تنبيه أذكار المساء", `تبقّى 10 دقائق قبل منتصف الليل — متبقي لك ${eRem} من أذكار المساء.`);
      sendBrowserNotification("تنبيه أذكار المساء", `تبقّى 10 دقائق قبل منتصف الليل — متبقي لك ${eRem} من أذكار المساء.`);
    }
  }

  const JUZ_START_PAGES = [
    1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
    201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
    402, 422, 442, 462, 482, 502, 522, 542, 562, 582
  ];

  function getHijriDateParts() {
    const today = getTodayKey();
    if (
      state.prayerCache &&
      state.prayerCache.date === today &&
      Number(state.prayerCache.hijriMonth) > 0 &&
      Number(state.prayerCache.hijriDay) > 0
    ) {
      return {
        day: Number(state.prayerCache.hijriDay),
        month: Number(state.prayerCache.hijriMonth),
        year: Number(state.prayerCache.hijriYear) || 0
      };
    }
    try {
      const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "numeric",
        year: "numeric"
      }).formatToParts(new Date());
      return {
        day: Number((parts.find((p) => p.type === "day") || {}).value || 0),
        month: Number((parts.find((p) => p.type === "month") || {}).value || 0),
        year: Number((parts.find((p) => p.type === "year") || {}).value || 0)
      };
    } catch {
      return { day: 0, month: 0, year: 0 };
    }
  }

  function isRamadanNow() {
    return getHijriDateParts().month === 9;
  }

  function getSeasonState() {
    const { day, month, year } = getHijriDateParts();
    if (month === 9) {
      return { type: "ramadan", day, month, year };
    }
    if (month === 10 && day >= 1 && day <= 3) {
      return { type: "fitr", day, month, year };
    }
    if (month === 12 && day >= 10 && day <= 13) {
      return { type: "adha", day, month, year };
    }
    return { type: "normal", day, month, year };
  }

  function updateRamadanUI() {
    const season = getSeasonState();
    const isRamadan = season.type === "ramadan";
    const isEid = season.type === "fitr" || season.type === "adha";

    document.body.classList.toggle("is-ramadan", isRamadan);
    document.body.classList.toggle("is-eid", isEid);

    if (el.ramadanGarland) {
      el.ramadanGarland.classList.toggle("hidden", !(isRamadan || isEid));
    }
    if (el.seasonBadgePill) {
      if (isRamadan) {
        el.seasonBadgePill.textContent = "🌙 رمضان كريم • تقبّل الله صيامكم وقيامكم";
      } else if (season.type === "fitr") {
        el.seasonBadgePill.textContent = "✨ عيد فطر مبارك • تقبّل الله منا ومنكم صالح الأعمال";
      } else if (season.type === "adha") {
        el.seasonBadgePill.textContent = "✨ عيد أضحى مبارك • كل عام وأنتم إلى الله أقرب";
      }
    }
    if (el.taraweehChip) {
      el.taraweehChip.classList.toggle("hidden", !isRamadan);
    }
    if (el.btnRamadanJuz) {
      if (isRamadan) {
        const juzNum = Math.min(30, Math.max(1, Number(season.day) || 1));
        el.btnRamadanJuz.dataset.juz = String(juzNum);
        el.btnRamadanJuz.textContent = tr(`جزء اليوم: ${toArabicDigits(juzNum)}`, `Today's Juz: ${juzNum}`);
        el.btnRamadanJuz.classList.remove("hidden");
      } else {
        el.btnRamadanJuz.classList.add("hidden");
      }
    }

    if (!state.celebratedSeasons || typeof state.celebratedSeasons !== "object") {
      state.celebratedSeasons = {};
    }
    if (isRamadan && season.day === 1) {
      const k = `ramadan-${season.year}`;
      if (!state.celebratedSeasons[k]) {
        state.celebratedSeasons[k] = true;
        saveState();
        showToast("رمضان مبارك 🌙", "أهلاً بشهر القرآن والطاعات — بارك الله لكم في رمضان وتقبّل صيامكم وقيامكم.");
        sendBrowserNotification("رمضان كريم 🌙", "تقبّل الله صيامكم وقيامكم وجعل شهركم سكينةً وبركة.");
      }
    } else if (season.type === "fitr" && season.day === 1) {
      const k = `fitr-${season.year}`;
      if (!state.celebratedSeasons[k]) {
        state.celebratedSeasons[k] = true;
        saveState();
        showToast("عيد فطر مبارك ✨", "تقبّل الله منا ومنكم الصيام والقيام — كل عام وأنتم بخير.");
        sendBrowserNotification("عيد فطر مبارك ✨", "تقبّل الله منا ومنكم — كل عام وأنتم بخير.");
      }
    } else if (season.type === "adha" && season.day === 10) {
      const k = `adha-${season.year}`;
      if (!state.celebratedSeasons[k]) {
        state.celebratedSeasons[k] = true;
        saveState();
        showToast("عيد أضحى مبارك ✨", "كل عام وأنتم بخير — تقبّل الله طاعاتكم وأعاده عليكم باليُمن والبركات.");
        sendBrowserNotification("عيد أضحى مبارك ✨", "كل عام وأنتم بخير وتقبّل الله طاعاتكم.");
      }
    }
  }

  function checkDayRollover() {
    const today = getTodayKey();
    if (state.dailyDate !== today) {
      resetDailyData(state);
      el.checkDuha.checked = false;
      if (el.checkShaf) el.checkShaf.checked = false;
      el.checkWitr.checked = false;
      if (el.checkTaraweeh) el.checkTaraweeh.checked = false;
      saveState();
      updateDailySummary();
      renderPrayers(currentTimings, el.prayerDateLine.textContent);
      renderAdhkar();
      fetchPrayerTimes(true);
    }
    updateRamadanUI();
    checkMorningAsrReset();
    checkAdhkarEndingReminders();
  }

  function renderPrayers(timings, hijriLabel) {
    currentTimings = timings;
    if (hijriLabel) {
      el.prayerDateLine.textContent = hijriLabel;
    }

    const next = timings ? getNextPrayerInfo(timings) : null;
    el.prayersList.innerHTML = "";

    PRAYER_LABELS.forEach((p) => {
      const isDone = Boolean(state.prayersDone[p.key]);
      const isNext = next && next.key === p.key && p.obligatory;

      const row = document.createElement("div");
      row.className = `prayer-row${isDone ? " is-done" : ""}${isNext ? " is-next" : ""}`;

      const left = document.createElement("div");
      left.className = "prayer-left";

      if (p.obligatory) {
        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "prayer-check-btn";
        checkBtn.setAttribute("aria-label", `تسجيل صلاة ${p.name}`);
        checkBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        checkBtn.addEventListener("click", () => {
          const markedDone = !state.prayersDone[p.key];
          state.prayersDone[p.key] = markedDone;
          recordWeeklyMetric("prayers", markedDone ? 1 : -1);
          saveState();
          updateDailySummary();
          renderPrayers(currentTimings, el.prayerDateLine.textContent);
          if (markedDone) {
            showToast("مبارك! تقبّل الله منك", `لقد صليت صلاة ${p.name}.`);
            sendBrowserNotification("مبارك! تقبّل الله منك", `لقد صليت صلاة ${p.name}.`);
          }
        });
        left.appendChild(checkBtn);
      }

      const nameSpan = document.createElement("span");
      nameSpan.className = "prayer-name";
      nameSpan.textContent = (isEn() && I18N.PRAYER_NAMES_EN && I18N.PRAYER_NAMES_EN[p.key]) || p.name;
      left.appendChild(nameSpan);

      if (isNext) {
        const badge = document.createElement("span");
        badge.className = "prayer-badge-next";
        badge.textContent = tr("القادمة", "Next");
        left.appendChild(badge);
      }

      const timeSpan = document.createElement("span");
      timeSpan.className = "prayer-time";
      timeSpan.textContent = timings && timings[p.key] ? formatTime12Arabic(timings[p.key]) : "—";

      row.append(left, timeSpan);
      el.prayersList.appendChild(row);
    });

    updateNextPrayerCountdown();
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(updateNextPrayerCountdown, 1000);
    if (timings) scheduleAndroidPrayerAlarms(timings);
  }

  function getCalcMethodByCountry(countryCode = "", cityStr = "") {
    const cc = String(countryCode || "").toUpperCase();
    const low = String(cityStr || "").toLowerCase();
    if (cc === "EG" || low.includes("egypt")) return 5;
    if (cc === "SA" || low.includes("saudi")) return 4;
    if (["AE", "QA", "KW", "BH", "OM"].includes(cc) || low.includes("emirates") || low.includes("dubai")) return 8;
    if (cc === "TR" || low.includes("turkey")) return 13;
    if (["US", "CA"].includes(cc) || low.includes("united states") || low.includes("canada")) return 2;
    if (cc === "FR" || low.includes("france")) return 12;
    if (["SG", "MY", "ID"].includes(cc) || low.includes("malaysia") || low.includes("indonesia")) return 11;
    if (["PK", "IN", "BD"].includes(cc)) return 1;
    return 3;
  }

  async function resolveAutoLocation() {
    try {
      const res = await fetch("https://ipwho.is/?fields=success,city,country,country_code,latitude,longitude");
      if (res.ok) {
        const d = await res.json();
        if (d && d.success && typeof d.latitude === "number" && typeof d.longitude === "number") {
          return {
            lat: d.latitude,
            lng: d.longitude,
            countryCode: d.country_code || "",
            label: [d.city, d.country].filter(Boolean).join(", ") || "Auto"
          };
        }
      }
    } catch {
      // fallback to browser geolocation
    }
    if (navigator.geolocation) {
      return await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            countryCode: "",
            label: tr("موقعي الحالي", "My Location")
          }),
          reject,
          { timeout: 6000, maximumAge: 600000 }
        );
      });
    }
    throw new Error("Location unavailable");
  }

  function syncCitySelectUI() {
    if (!el.selectCity) return;
    if (state.city && state.city.startsWith("custom:")) {
      const label = state.city.slice(7);
      let opt = el.selectCity.querySelector('option[data-custom-saved="1"]');
      if (!opt) {
        opt = document.createElement("option");
        opt.dataset.customSaved = "1";
        const customPromptOpt = el.selectCity.querySelector('option[value="custom"]');
        el.selectCity.insertBefore(opt, customPromptOpt);
      }
      opt.value = state.city;
      opt.textContent = `📍 ${label}`;
      el.selectCity.value = state.city;
      if (el.inputCustomCity) el.inputCustomCity.value = label;
    } else if (el.selectCity.querySelector(`option[value="${state.city}"]`)) {
      el.selectCity.value = state.city;
    } else {
      el.selectCity.value = "Cairo,Egypt";
    }
  }

  function formatHijriHeader(hijri, locPrefix = "") {
    if (!hijri) return locPrefix || "";
    const datePart = isEn()
      ? `${hijri.weekday?.en || ""} • ${hijri.day} ${hijri.month?.en || ""} ${hijri.year} AH`
      : `${hijri.weekday?.ar || ""} • ${hijri.day} ${hijri.month?.ar || ""} ${hijri.year} هـ`;
    return locPrefix ? `📍 ${locPrefix} • ${datePart}` : datePart;
  }

  async function fetchPrayerTimes(force = false) {
    const today = getTodayKey();
    const hasCityCache = Boolean(
      state.prayerCache &&
      state.prayerCache.timings &&
      state.prayerCache.city === state.city
    );
    if (!force && hasCityCache && state.prayerCache.date === today) {
      const cachedHdr = state.prayerCache.hijriData
        ? formatHijriHeader(state.prayerCache.hijriData, state.prayerCache.locationLabel || "")
        : state.prayerCache.hijriLabel;
      renderPrayers(state.prayerCache.timings, cachedHdr);
      return;
    }

    if (hasCityCache && !currentTimings) {
      renderPrayers(
        state.prayerCache.timings,
        tr("معروض آخر تحديث — جاري التحديث...", "Showing cached times — updating...")
      );
    } else {
      el.prayerDateLine.textContent = tr("جاري تحديث مواقيت الصلاة...", "Updating prayer times...");
    }

    try {
      let url = "";
      let locLabel = "";
      if (state.city === "auto") {
        const loc = await resolveAutoLocation();
        const method = getCalcMethodByCountry(loc.countryCode, loc.label);
        const ts = Math.floor(Date.now() / 1000);
        url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${loc.lat}&longitude=${loc.lng}&method=${method}`;
        locLabel = loc.label;
      } else if (state.city && state.city.startsWith("custom:")) {
        const addr = state.city.slice(7).trim();
        const method = getCalcMethodByCountry("", addr);
        url = `https://api.aladhan.com/v1/timingsByAddress?address=${encodeURIComponent(addr)}&method=${method}`;
        locLabel = addr;
      } else {
        const [city, country] = (state.city || "Cairo,Egypt").split(",");
        const method = getCalcMethodByCountry("", country);
        url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error("API error");
      const json = await res.json();
      const timings = json.data.timings;
      const hijri = json.data.date.hijri;
      const meta = json.data.meta || {};
      const hijriLabel = formatHijriHeader(hijri, locLabel);

      state.prayerCache = {
        date: today,
        city: state.city,
        locationLabel: locLabel,
        coords: (typeof meta.latitude === "number" && typeof meta.longitude === "number")
          ? { lat: meta.latitude, lng: meta.longitude }
          : (state.prayerCache && state.prayerCache.coords) || null,
        timings,
        hijriLabel,
        hijriData: hijri,
        hijriDay: Number(hijri.day || 0),
        hijriMonth: Number(hijri.month && hijri.month.number ? hijri.month.number : 0),
        hijriYear: Number(hijri.year || 0)
      };
      saveState();
      updateRamadanUI();
      renderPrayers(timings, hijriLabel);
    } catch {
      if (hasCityCache) {
        const cachedDate = state.prayerCache.date ? ` (${state.prayerCache.date})` : "";
        const loc = state.prayerCache.locationLabel ? `📍 ${state.prayerCache.locationLabel} • ` : "";
        renderPrayers(
          state.prayerCache.timings,
          `${loc}${tr("بدون إنترنت — آخر تحديث محفوظ", "Offline — last saved times")}${cachedDate}`
        );
      } else {
        el.prayerDateLine.textContent = tr(
          "تعذر جلب المواقيت الآن — يمكنك استخدام قائمة الصلوات يدوياً",
          "Could not load prayer times — check your city or connection"
        );
        renderPrayers(null, null);
      }
    }
  }

  function ensurePrayerTimesLoaded() {
    if (!currentTimings) {
      fetchPrayerTimes(false);
    }
  }

  el.selectCity.addEventListener("change", () => {
    const val = el.selectCity.value;
    if (val === "custom") {
      if (el.cityCustomForm) {
        el.cityCustomForm.classList.remove("hidden");
        if (el.inputCustomCity) el.inputCustomCity.focus();
      }
      return;
    }
    if (el.cityCustomForm) el.cityCustomForm.classList.add("hidden");
    state.city = val;
    saveState();
    fetchPrayerTimes(true);
  });

  if (el.btnDetectLocation) {
    el.btnDetectLocation.addEventListener("click", () => {
      if (el.cityCustomForm) el.cityCustomForm.classList.add("hidden");
      state.city = "auto";
      syncCitySelectUI();
      saveState();
      fetchPrayerTimes(true);
    });
  }

  if (el.cityCustomForm) {
    el.cityCustomForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const addr = (el.inputCustomCity && el.inputCustomCity.value.trim()) || "";
      if (!addr) return;
      state.city = `custom:${addr}`;
      syncCitySelectUI();
      el.cityCustomForm.classList.add("hidden");
      saveState();
      fetchPrayerTimes(true);
    });
  }

  el.btnRefreshPrayers.addEventListener("click", () => {
    fetchPrayerTimes(true);
  });

  el.checkDuha.addEventListener("change", () => {
    state.sunnahDone.duha = el.checkDuha.checked;
    saveState();
    if (el.checkDuha.checked) {
      showToast("مبارك! تقبّل الله صلاة الضحى", "صدقةٌ عن كل مِفصل في جسدك — بارك الله في يومك.");
      sendBrowserNotification("مبارك! تقبّل الله صلاة الضحى", "أديت صلاة الأوابين — بارك الله في يومك.");
    }
  });

  if (el.checkShaf) {
    el.checkShaf.addEventListener("change", () => {
      state.sunnahDone.shaf = el.checkShaf.checked;
      saveState();
      if (el.checkShaf.checked) {
        showToast("تقبّل الله صلاة الشفع", "بارك الله في قيامك وزادك خشوعاً وقرباً.");
        sendBrowserNotification("تقبّل الله صلاة الشفع", "بارك الله في قيامك.");
      }
    });
  }

  el.checkWitr.addEventListener("change", () => {
    state.sunnahDone.witr = el.checkWitr.checked;
    saveState();
    if (el.checkWitr.checked) {
      showToast("مبارك! تقبّل الله صلاة الوتر", "ختامٌ مبارك ليومك — نفع الله بك وتقبّل منك.");
      sendBrowserNotification("مبارك! تقبّل الله صلاة الوتر", "ختامٌ مبارك ليومك.");
    }
  });

  if (el.checkTaraweeh) {
    el.checkTaraweeh.addEventListener("change", () => {
      state.sunnahDone.taraweeh = el.checkTaraweeh.checked;
      recordWeeklyMetric("taraweeh", el.checkTaraweeh.checked ? 1 : -1);
      saveState();
      if (el.checkTaraweeh.checked) {
        showToast("مبارك! تقبّل الله التراويح", "من قام رمضان إيماناً واحتساباً غُفر له ما تقدّم من ذنبه.");
        sendBrowserNotification("مبارك! تقبّل الله التراويح", "تقبّل الله قيامك في رمضان.");
      }
    });
  }

  el.togglePrayerAlert.addEventListener("change", () => {
    state.prayerAlertEnabled = el.togglePrayerAlert.checked;
    saveState();
    if (currentTimings) scheduleAndroidPrayerAlarms(currentTimings);
  });

  if (el.togglePrePrayerAlert) {
    el.togglePrePrayerAlert.addEventListener("change", () => {
      state.prePrayerAlertEnabled = el.togglePrePrayerAlert.checked;
      saveState();
      if (currentTimings) scheduleAndroidPrayerAlarms(currentTimings);
    });
  }

  // ---------------------------
  // Adhkar Checklist
  // ---------------------------
  let activeAdhkarCategory = "morning";
  let adhkarAutoResetTimer = null;

  const ADHKAR_CATEGORY_NAMES = {
    morning: "أذكار الصباح",
    evening: "أذكار المساء",
    studyExams: "أذكار المذاكرة والامتحانات",
    repentance: "أدعية التوبة إلى الله",
    work: "أدعية العمل والتوكل",
    afterPrayer: "أذكار بعد الصلاة",
    sleep: "أذكار النوم",
    tasbeeh: "التسابيح السريعة"
  };

  const AUTO_REFRESH_ON_COMPLETE = new Set(["afterPrayer", "tasbeeh", "studyExams", "repentance", "work"]);

  function renderAdhkar(justCompletedAction = false) {
    const items = window.APP_DATA.adhkarCategories[activeAdhkarCategory] || [];
    el.adhkarList.innerHTML = "";

    let completedCount = 0;

    items.forEach((item) => {
      const current = state.adhkarCounts[item.id] || 0;
      const done = current >= item.target;
      if (done) completedCount += 1;

      const card = document.createElement("div");
      card.className = `dhikr-card${done ? " completed" : ""}`;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");

      const p = document.createElement("p");
      p.className = "dhikr-text";
      p.textContent = item.text;

      const footer = document.createElement("div");
      footer.className = "dhikr-footer";

      const virtue = document.createElement("span");
      virtue.className = "dhikr-virtue";
      virtue.textContent = (isEn() && I18N.ADHKAR_NOTES_EN && I18N.ADHKAR_NOTES_EN[item.id])
        ? I18N.ADHKAR_NOTES_EN[item.id]
        : item.note;

      const actions = document.createElement("div");
      actions.className = "dhikr-actions";

      if (item.target > 1) {
        const quickBtn = document.createElement("button");
        quickBtn.type = "button";
        quickBtn.className = "dhikr-quick-done";
        quickBtn.title = done ? "إعادة للتصفير" : "تحديد كمكتمل مباشرة";
        quickBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        quickBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.adhkarCounts[item.id] = done ? 0 : item.target;
          saveState();
          renderAdhkar(!done);
        });
        actions.appendChild(quickBtn);
      }

      const pill = document.createElement("span");
      pill.className = "dhikr-counter-pill";
      pill.textContent = done ? `✓ تم (${item.target})` : `${current} / ${item.target}`;
      actions.appendChild(pill);

      footer.append(virtue, actions);
      const enTrans = (isEn() && I18N.ADHKAR_TEXT_EN && I18N.ADHKAR_TEXT_EN[item.id]) || "";
      if (enTrans) {
        const transP = document.createElement("p");
        transP.className = "dhikr-translation";
        transP.textContent = enTrans;
        card.append(p, transP, footer);
      } else {
        card.append(p, footer);
      }

      const increment = () => {
        const val = state.adhkarCounts[item.id] || 0;
        if (val < item.target) {
          state.adhkarCounts[item.id] = val + 1;
          saveState();
          renderAdhkar(true);
        } else if (item.target === 1) {
          state.adhkarCounts[item.id] = 0;
          saveState();
          renderAdhkar(false);
        }
      };

      card.addEventListener("click", increment);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          increment();
        }
      });

      el.adhkarList.appendChild(card);
    });

    const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;
    el.adhkarProgressFill.style.width = `${pct}%`;
    el.adhkarProgressText.textContent = `تم إنجاز ${completedCount} من ${items.length} في هذا القسم`;

    if (justCompletedAction && items.length > 0 && completedCount === items.length) {
      const catName = ADHKAR_CATEGORY_NAMES[activeAdhkarCategory] || "الأذكار";
      recordWeeklyMetric("adhkar", 1);
      saveState();
      showToast("مبارك! تقبّل الله منك", `لقد انتهيت من قراءة ${catName} كاملة.`);

      if (AUTO_REFRESH_ON_COMPLETE.has(activeAdhkarCategory)) {
        const catToReset = activeAdhkarCategory;
        clearTimeout(adhkarAutoResetTimer);
        adhkarAutoResetTimer = setTimeout(() => {
          resetCategoryAdhkar(catToReset);
          saveState();
          if (activeAdhkarCategory === catToReset) {
            renderAdhkar(false);
          }
        }, 1200);
      }
    }
  }

  function selectTimeAppropriateAdhkar() {
    const now = new Date();
    const h = now.getHours();
    let cat = "morning";
    if (h >= 22 || h < 4) {
      cat = "sleep";
    } else if (state.prayerCache && state.prayerCache.timings && state.prayerCache.timings.Asr) {
      try {
        const asrDate = parseTime24ToTodayDate(state.prayerCache.timings.Asr);
        cat = !Number.isNaN(asrDate.getTime()) && now >= asrDate ? "evening" : (h >= 15 ? "evening" : "morning");
      } catch {
        cat = h >= 15 ? "evening" : "morning";
      }
    } else if (h >= 15) {
      cat = "evening";
    }
    activeAdhkarCategory = cat;
    document.querySelectorAll(".adhkar-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.cat === cat);
    });
  }

  document.querySelectorAll(".adhkar-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeAdhkarCategory = tab.dataset.cat;
      document.querySelectorAll(".adhkar-tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
      });
      renderAdhkar();
    });
  });

  el.btnResetAdhkar.addEventListener("click", () => {
    const items = window.APP_DATA.adhkarCategories[activeAdhkarCategory] || [];
    items.forEach((item) => {
      delete state.adhkarCounts[item.id];
    });
    saveState();
    renderAdhkar();
  });

  // ---------------------------
  // Daily Summary Top Bar
  // ---------------------------
  function updateDailySummary() {
    el.summarySessions.textContent = String(state.sessionsCompleted);
    const donePrayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].filter(
      (k) => state.prayersDone[k]
    ).length;
    el.summaryPrayers.textContent = String(donePrayers);
    if (el.mobSessionsCount) el.mobSessionsCount.textContent = String(state.sessionsCompleted);
    if (el.mobPrayersCount) el.mobPrayersCount.textContent = String(donePrayers);
  }

  // ---------------------------
  // Quran Reader & Friday Kahf Reminder
  // ---------------------------
  let mushafDownloading = false;
  let bundledFullQuran = null;
  const BISMILLAH_PREFIX = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

  function toArabicDigits(num) {
    return String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  }

  function highlightMushafQuickChips() {
    document.querySelectorAll(".mushaf-chip").forEach((chip) => {
      chip.classList.toggle("active", Number(chip.dataset.msurah) === Number(state.mushafSurah));
    });
  }

  function applyMushafFontSize() {
    el.mushafAyahs.style.setProperty("--mushaf-size", `${state.mushafFontSize}px`);
  }

  function updateBookmarkButton() {
    const bm = state.mushafBookmark;
    if (!bm || !bm.page) {
      el.btnResumeBookmark.classList.add("hidden");
      return;
    }
    const sObj = surahsList.find((s) => Number(s.number) === Number(bm.surah));
    const sName = sObj ? sObj.name : `${tr("سورة", "Surah")} ${bm.surah}`;
    el.btnResumeBookmark.textContent = tr(
      `متابعة: ${sName} • ص ${toArabicDigits(bm.page)}`,
      `Resume: ${sName} • p.${bm.page}`
    );
    el.btnResumeBookmark.classList.remove("hidden");
  }

  function renderMushafCurrentView() {
    updateBookmarkButton();
    loadMushafPage(state.mushafPage || 1);
  }

  async function ensureFullQuranLoaded() {
    if (Array.isArray(bundledFullQuran) && bundledFullQuran.length === 114) {
      return bundledFullQuran;
    }
    try {
      const localRes = await fetch("full-quran.json");
      if (localRes.ok) {
        const data = await localRes.json();
        if (Array.isArray(data) && data.length === 114) {
          bundledFullQuran = data;
          return bundledFullQuran;
        }
      }
    } catch {
      // ignore
    }
    try {
      const res = await fetch("https://api.alquran.cloud/v1/quran/quran-uthmani");
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && Array.isArray(json.data.surahs)) {
          bundledFullQuran = json.data.surahs.map((s) => ({
            number: s.number,
            name: s.name,
            revelationType: s.revelationType,
            ayahs: s.ayahs.map((a) => ({ numberInSurah: a.numberInSurah, text: a.text, p: a.page }))
          }));
          return bundledFullQuran;
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  function stripBismillahIfNeeded(surahNum, ayahNum, rawText) {
    let text = rawText || "";
    if (surahNum !== 1 && surahNum !== 9 && ayahNum === 1) {
      if (text.startsWith(BISMILLAH_PREFIX)) {
        text = text.slice(BISMILLAH_PREFIX.length).trim();
      } else {
        const words = text.split(" ");
        if (words.length > 4 && words[0].includes("بِسْمِ") && words[3].includes("ٱلرَّحِيم")) {
          text = words.slice(4).join(" ").trim();
        }
      }
    }
    return text;
  }

  async function loadMushafPage(pageNum, scrollToAyah = null, dir = "") {
    const p = Math.min(604, Math.max(1, Number(pageNum) || 1));
    const prevPage = state.mushafPage || 1;
    state.mushafPage = p;
    saveState();

    el.mushafPageInput.value = String(p);
    el.btnPrevPage.disabled = p <= 1;
    el.btnNextPage.disabled = p >= 604;
    if (el.btnBottomPrevPage) el.btnBottomPrevPage.disabled = p <= 1;
    if (el.btnBottomNextPage) el.btnBottomNextPage.disabled = p >= 604;
    if (el.mushafBottomPageLabel) {
      el.mushafBottomPageLabel.textContent = isEn() ? `${p} / 604` : `${toArabicDigits(p)} / ٦٠٤`;
    }

    if (dir || p !== prevPage) {
      const animDir = dir || (p > prevPage ? "next" : "prev");
      el.mushafAyahs.classList.remove("mushaf-anim-next", "mushaf-anim-prev");
      void el.mushafAyahs.offsetWidth;
      el.mushafAyahs.classList.add(animDir === "next" ? "mushaf-anim-next" : "mushaf-anim-prev");
    }

    el.mushafAyahs.innerHTML = '<p class="muted-text">جاري تحميل الصفحة...</p>';
    const full = await ensureFullQuranLoaded();
    if (!full) {
      el.mushafAyahs.innerHTML = '<p class="muted-text">تعذر تحميل المصحف — تأكد من اتصال الإنترنت.</p>';
      return;
    }

    const pageItems = [];
    const surahNamesOnPage = [];
    let firstSurahNumOnPage = null;
    full.forEach((s) => {
      s.ayahs.forEach((a) => {
        if (Number(a.p) === p) {
          pageItems.push({ surah: s, ayah: a });
          if (firstSurahNumOnPage === null) firstSurahNumOnPage = Number(s.number);
          const cleanName = (s.name || "").replace(/^سُورَةُ\s+/, "").replace(/^سورة\s+/, "");
          if (!surahNamesOnPage.includes(cleanName)) surahNamesOnPage.push(cleanName);
        }
      });
    });

    if (firstSurahNumOnPage !== null) {
      state.mushafSurah = firstSurahNumOnPage;
      el.mushafSurahSelect.value = String(firstSurahNumOnPage);
      highlightMushafQuickChips();
      saveState();
    }

    el.mushafSurahTitle.textContent = tr(`صفحة ${toArabicDigits(p)} من ٦٠٤`, `Page ${p} of 604`);
    el.mushafSurahMeta.textContent = tr(
      `${surahNamesOnPage.join(" • ")} — اضغط على أي آية أو «حفظ علامة» لتثبيت الوقوف`,
      `${surahNamesOnPage.join(" • ")} — tap any Ayah or Save Mark to bookmark`
    );
    el.mushafBismillah.classList.add("hidden");
    el.mushafAyahs.innerHTML = "";

    const bm = state.mushafBookmark;
    pageItems.forEach(({ surah, ayah }) => {
      const sNum = Number(surah.number);
      const cleanName = (surah.name || "").replace(/^سُورَةُ\s+/, "").replace(/^سورة\s+/, "");

      if (ayah.numberInSurah === 1) {
        const hdr = document.createElement("div");
        hdr.className = "mushaf-inline-surah";
        hdr.textContent = `سورة ${cleanName}`;
        el.mushafAyahs.appendChild(hdr);
        if (sNum !== 1 && sNum !== 9) {
          const bis = document.createElement("div");
          bis.className = "mushaf-inline-bismillah";
          bis.textContent = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
          el.mushafAyahs.appendChild(bis);
        }
      }

      const text = stripBismillahIfNeeded(sNum, ayah.numberInSurah, ayah.text);
      const span = document.createElement("span");
      span.className = "ayah-span";
      span.dataset.ayah = String(ayah.numberInSurah);
      if (bm && Number(bm.surah) === sNum && Number(bm.ayah) === Number(ayah.numberInSurah)) {
        span.classList.add("bookmarked");
      }

      const txtNode = document.createTextNode(text + " ");
      const numSpan = document.createElement("span");
      numSpan.className = "ayah-num";
      numSpan.textContent = `﴿${toArabicDigits(ayah.numberInSurah)}﴾ `;

      span.append(txtNode, numSpan);
      span.addEventListener("click", () => {
        state.mushafBookmark = { surah: sNum, ayah: ayah.numberInSurah, page: p };
        saveState();
        updateBookmarkButton();
        el.mushafAyahs.querySelectorAll(".ayah-span.bookmarked").forEach((b) => b.classList.remove("bookmarked"));
        span.classList.add("bookmarked");
        showToast("تم حفظ علامة الوقوف", `صفحة ${toArabicDigits(p)} — سورة ${cleanName} آية ${toArabicDigits(ayah.numberInSurah)}`);
      });

      el.mushafAyahs.appendChild(span);
    });

    if (scrollToAyah) {
      const targetEl = el.mushafAyahs.querySelector(`.ayah-span[data-ayah="${scrollToAyah}"]`);
      if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (dir && el.mushafReader) {
      el.mushafReader.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function jumpToSurahStartPage(surahNum) {
    const num = Math.min(114, Math.max(1, Number(surahNum) || 1));
    const full = await ensureFullQuranLoaded();
    if (!full) {
      el.mushafAyahs.innerHTML = '<p class="muted-text">تعذر تحميل المصحف — تأكد من اتصال الإنترنت.</p>';
      return;
    }
    const targetSurah = full.find((s) => Number(s.number) === num);
    const startPage = (targetSurah && targetSurah.ayahs && targetSurah.ayahs[0] && targetSurah.ayahs[0].p)
      ? Number(targetSurah.ayahs[0].p)
      : 1;
    await loadMushafPage(startPage, 1);
  }

  async function refreshMushafOfflineButton() {
    if (!window.sakinaDesktop || typeof window.sakinaDesktop.hasFullMushaf !== "function") {
      return;
    }
    el.btnDownloadMushaf.classList.remove("hidden");
    const hasAll = await window.sakinaDesktop.hasFullMushaf();
    el.btnDownloadMushaf.disabled = mushafDownloading || hasAll;
    el.btnDownloadMushaf.classList.toggle("is-saved", hasAll);
    if (mushafDownloading) {
      el.btnDownloadMushaf.textContent = "جاري حفظ المصحف...";
    } else if (hasAll) {
      el.btnDownloadMushaf.textContent = "المصحف محفوظ بدون نت ✓";
    } else {
      el.btnDownloadMushaf.textContent = "حفظ المصحف بدون نت";
    }
  }

  el.mushafSurahSelect.addEventListener("change", () => {
    jumpToSurahStartPage(el.mushafSurahSelect.value);
  });

  document.querySelectorAll(".mushaf-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      jumpToSurahStartPage(chip.dataset.msurah);
    });
  });

  el.btnFontDec.addEventListener("click", () => {
    state.mushafFontSize = Math.max(18, state.mushafFontSize - 2);
    applyMushafFontSize();
    saveState();
  });

  el.btnFontInc.addEventListener("click", () => {
    state.mushafFontSize = Math.min(42, state.mushafFontSize + 2);
    applyMushafFontSize();
    saveState();
  });

  function goNextMushafPage() {
    if (state.mushafPage < 604) loadMushafPage(state.mushafPage + 1, null, "next");
  }

  function goPrevMushafPage() {
    if (state.mushafPage > 1) loadMushafPage(state.mushafPage - 1, null, "prev");
  }

  el.btnPrevPage.addEventListener("click", goPrevMushafPage);
  el.btnNextPage.addEventListener("click", goNextMushafPage);
  if (el.btnBottomPrevPage) el.btnBottomPrevPage.addEventListener("click", goPrevMushafPage);
  if (el.btnBottomNextPage) el.btnBottomNextPage.addEventListener("click", goNextMushafPage);

  if (el.btnMushafToolsToggle && el.mushafCard) {
    el.btnMushafToolsToggle.addEventListener("click", () => {
      const open = el.mushafCard.classList.toggle("tools-open");
      el.btnMushafToolsToggle.setAttribute("aria-expanded", String(open));
    });
  }

  if (el.mushafReader) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeStartTime = 0;
    el.mushafReader.addEventListener("touchstart", (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
      swipeStartTime = Date.now();
    }, { passive: true });
    el.mushafReader.addEventListener("touchend", (e) => {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      if (Date.now() - swipeStartTime > 700) return;
      const sel = window.getSelection ? window.getSelection().toString() : "";
      if (sel && sel.trim().length > 0) return;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (dx > 0) goNextMushafPage();
        else goPrevMushafPage();
      }
    }, { passive: true });
  }

  el.mushafPageInput.addEventListener("change", () => {
    loadMushafPage(el.mushafPageInput.value);
  });

  el.btnBookmarkPage.addEventListener("click", async () => {
    const p = Number(state.mushafPage) || 1;
    const full = await ensureFullQuranLoaded();
    let firstSurah = state.mushafSurah || 1;
    let firstAyah = 1;
    if (full) {
      for (const s of full) {
        const hit = s.ayahs.find((a) => Number(a.p) === p);
        if (hit) {
          firstSurah = s.number;
          firstAyah = hit.numberInSurah;
          break;
        }
      }
    }
    state.mushafBookmark = { surah: firstSurah, ayah: firstAyah, page: p };
    saveState();
    updateBookmarkButton();
    showToast("تم حفظ علامة الصفحة", `تم تثبيت علامة الوقوف على صفحة ${toArabicDigits(p)}.`);
  });

  el.btnResumeBookmark.addEventListener("click", () => {
    if (!state.mushafBookmark || !state.mushafBookmark.page) return;
    loadMushafPage(state.mushafBookmark.page, state.mushafBookmark.ayah);
  });

  el.btnDownloadMushaf.addEventListener("click", async () => {
    if (mushafDownloading || !window.sakinaDesktop || typeof window.sakinaDesktop.downloadFullMushaf !== "function") {
      return;
    }
    mushafDownloading = true;
    await refreshMushafOfflineButton();
    const res = await window.sakinaDesktop.downloadFullMushaf();
    mushafDownloading = false;
    await refreshMushafOfflineButton();
    if (res && res.ok) {
      const mb = (res.sizeBytes / (1024 * 1024)).toFixed(1);
      showToast("تم حفظ المصحف كاملاً", `تم تحميل الـ 114 سورة (${mb} MB) وتعمل بدون إنترنت.`);
    } else {
      showToast("تعذر تحميل المصحف", "تأكد من اتصال الإنترنت وحاول مجدداً.");
    }
  });

  // Friday Surah Al-Kahf Window: Thursday after Maghrib -> Friday before Maghrib
  function getKahfWindowState() {
    const now = new Date();
    const day = now.getDay(); // 4 = Thursday, 5 = Friday
    let maghribToday = new Date(now);
    if (currentTimings && currentTimings.Maghrib) {
      maghribToday = parseTime24ToTodayDate(currentTimings.Maghrib);
    } else {
      maghribToday.setHours(17, 30, 0, 0);
    }

    if (day === 4 && now >= maghribToday) {
      const fri = new Date(now);
      fri.setDate(fri.getDate() + 1);
      const key = `${fri.getFullYear()}-${String(fri.getMonth() + 1).padStart(2, "0")}-${String(fri.getDate()).padStart(2, "0")}`;
      return { active: true, label: tr("ليلة الجمعة", "Friday Night"), fridayKey: key };
    }

    if (day === 5 && now < maghribToday) {
      const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      return { active: true, label: tr("يوم الجمعة", "Friday"), fridayKey: key };
    }

    return { active: false, label: "", fridayKey: null };
  }

  let fridaySalawatNotifiedThisRun = false;
  let fridaySalawatDismissedThisRun = false;

  function updateFridaySalawatUI(info) {
    if (!el.fridaySalawatBar) return;
    if (!info || !info.active) {
      el.fridaySalawatBar.classList.add("hidden");
      return;
    }

    if (!state.fridaySalawat || state.fridaySalawat.key !== info.fridayKey) {
      state.fridaySalawat = { key: info.fridayKey, count: 0 };
      saveState();
    }

    const cnt = Number(state.fridaySalawat.count || 0);
    if (el.fridaySalawatLabel) el.fridaySalawatLabel.textContent = info.label;
    if (el.fridaySalawatCount) {
      el.fridaySalawatCount.textContent = cnt >= 100
        ? `✓ ${fmtNum(cnt)}`
        : `${fmtNum(cnt)} / ${fmtNum(100)}`;
    }
    if (el.btnFridaySalawatTap) {
      el.btnFridaySalawatTap.classList.toggle("is-done", cnt >= 100);
    }
    el.fridaySalawatBar.classList.toggle("hidden", fridaySalawatDismissedThisRun);

    if (!fridaySalawatNotifiedThisRun) {
      fridaySalawatNotifiedThisRun = true;
      setTimeout(() => {
        showToast(
          tr("صلِّ على محمد ﷺ", "Send Blessings on the Prophet ﷺ"),
          tr(`${info.label} — أكثر من الصلاة على النبي ﷺ (وردك الخاص متاح أعلى الشاشة).`, `${info.label} — send abundant salawat upon the Prophet ﷺ (counter available at the top).`)
        );
        sendBrowserNotification(
          tr("صلِّ على محمد ﷺ", "Send Blessings on the Prophet ﷺ"),
          tr(`${info.label} — لا تنسَ الإكثار من الصلاة على النبي ﷺ قبل مغرب الجمعة.`, `${info.label} — remember to send salawat before Friday Maghrib.`)
        );
      }, 1500);
    }
  }

  function updateKahfReminder() {
    const info = getKahfWindowState();
    const isDone = info.active && state.kahfDoneFriday === info.fridayKey;

    el.kahfBanner.classList.toggle("hidden", !info.active);
    el.kahfTabDot.classList.toggle("hidden", !info.active || isDone);
    if (el.mobileKahfDot) el.mobileKahfDot.classList.toggle("hidden", !info.active || isDone);

    if (info.active) {
      el.kahfWindowLabel.textContent = info.label;
      el.checkKahfDone.checked = isDone;

      if (!isDone && state.kahfNotifiedFriday !== info.fridayKey) {
        state.kahfNotifiedFriday = info.fridayKey;
        saveState();
        showToast("تذكير سورة الكهف", `${info.label} — لا تنسَ قراءة سورة الكهف قبل مغرب الجمعة.`);
        sendBrowserNotification("تذكير سورة الكهف", `${info.label} — وقت قراءة سورة الكهف متاح حتى مغرب الجمعة.`);
      }
    }
    updateFridaySalawatUI(info);
  }

  if (el.btnFridaySalawatTap) {
    el.btnFridaySalawatTap.addEventListener("click", () => {
      const info = getKahfWindowState();
      if (!info.active) return;
      if (!state.fridaySalawat || state.fridaySalawat.key !== info.fridayKey) {
        state.fridaySalawat = { key: info.fridayKey, count: 0 };
      }
      state.fridaySalawat.count = Number(state.fridaySalawat.count || 0) + 1;
      recordWeeklyMetric("tasbeeh", 1);
      saveState();
      updateFridaySalawatUI(info);
      if (state.fridaySalawat.count === 100) {
        showToast("مبارك! صليت على النبي ﷺ ١٠٠ مرة", "نفع الله بك وجعل لك بها نوراً وسكينة في يوم الجمعة 🌿");
      }
    });
  }

  if (el.btnFridaySalawatDismiss) {
    el.btnFridaySalawatDismiss.addEventListener("click", () => {
      fridaySalawatDismissedThisRun = true;
      if (el.fridaySalawatBar) el.fridaySalawatBar.classList.add("hidden");
    });
  }

  el.btnOpenKahf.addEventListener("click", () => {
    switchPage("quran");
    jumpToSurahStartPage(18);
  });

  el.checkKahfDone.addEventListener("change", () => {
    const info = getKahfWindowState();
    if (!info.active) return;
    state.kahfDoneFriday = el.checkKahfDone.checked ? info.fridayKey : null;
    saveState();
    updateKahfReminder();
  });

  // ---------------------------
  // Desktop App Blocker (Electron)
  // ---------------------------
  let focusSessionLocked = false;

  const BLOCKER_PRESETS = [
    { exe: "chrome.exe", label: "Google Chrome" },
    { exe: "msedge.exe", label: "Microsoft Edge" },
    { exe: "firefox.exe", label: "Firefox" },
    { exe: "discord.exe", label: "Discord" },
    { exe: "telegram.exe", label: "Telegram" },
    { exe: "whatsapp.exe", label: "WhatsApp" },
    { exe: "spotify.exe", label: "Spotify" },
    { exe: "steam.exe", label: "Steam" }
  ];

  function hasDesktopBlocker() {
    return Boolean(window.sakinaDesktop && typeof window.sakinaDesktop.startAppBlocker === "function");
  }

  function hasAndroidBridge() {
    return Boolean(window.SakinaAndroid && typeof window.SakinaAndroid.startSessionLock === "function");
  }

  const ANDROID_PRESET_APPS = [
    { pkg: "com.google.android.youtube", label: "YouTube" },
    { pkg: "com.zhiliaoapp.musically", label: "TikTok" },
    { pkg: "com.instagram.android", label: "Instagram" },
    { pkg: "com.facebook.katana", label: "Facebook" },
    { pkg: "com.twitter.android", label: "X / Twitter" },
    { pkg: "com.whatsapp", label: "WhatsApp" },
    { pkg: "org.telegram.messenger", label: "Telegram" },
    { pkg: "com.discord", label: "Discord" },
    { pkg: "com.reddit.frontpage", label: "Reddit" },
    { pkg: "com.netflix.mediaclient", label: "Netflix" }
  ];

  function getAndroidLockMode() {
    if (state.androidLockEnabled === false) return "none";
    const m = state.androidLockMode || "strict";
    return (m === "selective" || m === "none") ? m : "strict";
  }

  function startAndroidLock() {
    if (!hasAndroidBridge()) return;
    const mode = getAndroidLockMode();
    if (mode === "none") return;
    const pkgs = Array.isArray(state.androidBlockedPackages) ? state.androidBlockedPackages : [];
    if (typeof window.SakinaAndroid.startSessionLockWithConfig === "function") {
      window.SakinaAndroid.startSessionLockWithConfig(mode, JSON.stringify(pkgs));
    } else {
      window.SakinaAndroid.startSessionLock();
    }
    if (el.androidLockPillText) {
      el.androidLockPillText.textContent = mode === "selective"
        ? `🛡️ حظر المشتتات نشط (${pkgs.length} تطبيق) — التابلت متاح للمذاكرة والشغل`
        : "🔒 الهاتف مقفول للتركيز — لن يُفتح إلا بانتهاء وقت الجلسة";
    }
    el.androidLockPill.classList.remove("hidden");
  }

  function stopAndroidLock() {
    if (!hasAndroidBridge()) return;
    window.SakinaAndroid.stopSessionLock();
    el.androidLockPill.classList.add("hidden");
  }

  function refreshAndroidPermissionsUI() {
    if (!hasAndroidBridge()) return;
    const mode = getAndroidLockMode();
    if (el.androidSelectivePanel) {
      el.androidSelectivePanel.classList.toggle("hidden", mode !== "selective");
    }
    if (el.btnAndroidOverlayPerm && typeof window.SakinaAndroid.hasOverlayPermission === "function") {
      const hasOverlay = window.SakinaAndroid.hasOverlayPermission();
      el.btnAndroidOverlayPerm.classList.toggle("hidden", Boolean(hasOverlay) || mode === "none");
    }
    if (el.btnAndroidUsagePerm && typeof window.SakinaAndroid.hasUsageAccessPermission === "function") {
      const hasUsage = window.SakinaAndroid.hasUsageAccessPermission();
      el.btnAndroidUsagePerm.classList.toggle("hidden", Boolean(hasUsage) || mode !== "selective");
    }
  }

  function renderAndroidSelectiveAppsUI() {
    if (!el.androidAppPresets) return;
    if (!Array.isArray(state.androidBlockedPackages)) state.androidBlockedPackages = [];
    const selectedSet = new Set(state.androidBlockedPackages);
    el.androidAppPresets.innerHTML = "";
    ANDROID_PRESET_APPS.forEach((p) => {
      const selected = selectedSet.has(p.pkg);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `blocker-chip${selected ? " selected" : ""}`;
      btn.textContent = selected ? `✓ ${p.label}` : p.label;
      btn.addEventListener("click", () => {
        if (focusSessionLocked) {
          showToast("الجلسة نشطة", "لا يمكن تعديل التطبيقات المحظورة قبل انتهاء الجلسة.");
          return;
        }
        if (selectedSet.has(p.pkg)) {
          state.androidBlockedPackages = state.androidBlockedPackages.filter((x) => x !== p.pkg);
        } else {
          state.androidBlockedPackages.push(p.pkg);
        }
        saveState();
        renderAndroidSelectiveAppsUI();
      });
      el.androidAppPresets.appendChild(btn);
    });
    if (el.androidBlockedCount) {
      el.androidBlockedCount.textContent = `محدد: ${state.androidBlockedPackages.length} تطبيق`;
    }
  }

  function scheduleAndroidPrayerAlarms(timings) {
    if (!hasAndroidBridge() || typeof window.SakinaAndroid.schedulePrayerAlarms !== "function") return;
    if ((!state.prayerAlertEnabled && state.prePrayerAlertEnabled === false) || !timings) {
      if (typeof window.SakinaAndroid.cancelPrayerAlarms === "function") {
        window.SakinaAndroid.cancelPrayerAlarms();
      }
      return;
    }
    try {
      window.SakinaAndroid.schedulePrayerAlarms(JSON.stringify({
        Fajr: timings.Fajr,
        Dhuhr: timings.Dhuhr,
        Asr: timings.Asr,
        Maghrib: timings.Maghrib,
        Isha: timings.Isha,
        adhanEnabled: state.prayerAlertEnabled !== false,
        preEnabled: state.prePrayerAlertEnabled !== false
      }));
    } catch {
      // ignore
    }
  }

  function setFocusSessionLocked(locked) {
    focusSessionLocked = Boolean(locked);
    el.btnTimerReset.disabled = focusSessionLocked;
    el.btnTimerSkip.disabled = focusSessionLocked;
    el.modeBreak.disabled = focusSessionLocked;
    el.inputFocusMins.disabled = focusSessionLocked;
    if (el.toggleBlockerEnabled) {
      el.toggleBlockerEnabled.disabled = focusSessionLocked;
    }
    if (el.selectAndroidLockMode) {
      el.selectAndroidLockMode.disabled = focusSessionLocked;
    }
    if (window.sakinaDesktop && typeof window.sakinaDesktop.setFocusLock === "function") {
      window.sakinaDesktop.setFocusLock(focusSessionLocked);
    }
  }

  function normalizeExe(raw) {
    if (!raw) return "";
    let clean = raw.trim().split(/[\\/]/).pop().toLowerCase();
    if (!clean) return "";
    if (!clean.endsWith(".exe")) clean += ".exe";
    return clean;
  }

  function getAppLabel(exe) {
    if (exe === "whatsapp.root.exe") return "WhatsApp";
    if (exe === "steamwebhelper.exe") return "Steam";
    const found = BLOCKER_PRESETS.find((p) => p.exe === exe);
    return found ? found.label : exe.replace(/\.exe$/i, "");
  }

  function toggleBlockedApp(rawExe, forceAdd = false) {
    const exe = normalizeExe(rawExe);
    if (!exe) return;
    const exists = state.blockedApps.includes(exe);
    if (exists && !forceAdd) {
      if (focusSessionLocked) {
        showToast("الجلسة مقفولة", "لا يمكن إزالة تطبيق من الحظر قبل انتهاء الجلسة.");
        return;
      }
      state.blockedApps = state.blockedApps.filter((a) => a !== exe);
    } else if (!exists) {
      state.blockedApps.push(exe);
    }
    saveState();
    renderBlockerUI();
    if (focusSessionLocked) {
      startDesktopBlocker();
    }
  }

  const SITE_PRESETS = [
    { site: "youtube.com", label: "YouTube" },
    { site: "facebook.com", label: "Facebook" },
    { site: "instagram.com", label: "Instagram" },
    { site: "tiktok.com", label: "TikTok" },
    { site: "x.com", label: "X / Twitter" },
    { site: "reddit.com", label: "Reddit" }
  ];

  function normalizeSite(raw) {
    if (!raw) return "";
    let s = raw.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split("?")[0];
    s = s.replace(/^www\./, "");
    return s && s.includes(".") ? s : "";
  }

  function toggleBlockedSite(rawSite, forceAdd = false) {
    const site = normalizeSite(rawSite);
    if (!site) return;
    if (!Array.isArray(state.blockedSites)) state.blockedSites = [];
    const exists = state.blockedSites.includes(site);
    if (exists && !forceAdd) {
      if (focusSessionLocked) {
        showToast("الجلسة مقفولة", "لا يمكن إزالة موقع من الحظر قبل انتهاء الجلسة.");
        return;
      }
      state.blockedSites = state.blockedSites.filter((s) => s !== site);
    } else if (!exists) {
      state.blockedSites.push(site);
    }
    saveState();
    renderBlockerUI();
    if (focusSessionLocked) {
      startDesktopBlocker();
    }
  }

  function renderBlockerUI() {
    if (!hasDesktopBlocker()) return;
    if (!Array.isArray(state.blockedSites)) state.blockedSites = [];
    const totalCount = state.blockedApps.length + state.blockedSites.length;
    el.labelBlockerBtn.textContent = totalCount > 0 ? `حظر (${totalCount})` : "حظر التطبيقات";

    el.blockerPresets.innerHTML = "";
    BLOCKER_PRESETS.forEach((p) => {
      const selected = state.blockedApps.includes(p.exe);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `blocker-chip${selected ? " selected" : ""}`;
      btn.textContent = selected ? `✓ ${p.label}` : p.label;
      btn.addEventListener("click", () => toggleBlockedApp(p.exe));
      el.blockerPresets.appendChild(btn);
    });

    el.blockerSelectedChips.innerHTML = "";
    if (state.blockedApps.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted-text";
      empty.textContent = "لم تختر أي تطبيقات للحظر بعد.";
      el.blockerSelectedChips.appendChild(empty);
    } else {
      state.blockedApps.forEach((exe) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "blocker-chip selected";
        chip.title = "اضغط لإزالة من قائمة الحظر";
        chip.textContent = `${getAppLabel(exe)} (${exe}) ×`;
        chip.addEventListener("click", () => toggleBlockedApp(exe));
        el.blockerSelectedChips.appendChild(chip);
      });
    }

    el.blockerSitePresets.innerHTML = "";
    SITE_PRESETS.forEach((p) => {
      const selected = state.blockedSites.includes(p.site);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `blocker-chip${selected ? " selected" : ""}`;
      btn.textContent = selected ? `✓ ${p.label}` : p.label;
      btn.addEventListener("click", () => toggleBlockedSite(p.site));
      el.blockerSitePresets.appendChild(btn);
    });

    el.blockerSiteChips.innerHTML = "";
    state.blockedSites.forEach((site) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "blocker-chip selected";
      chip.textContent = `${site} ×`;
      chip.addEventListener("click", () => toggleBlockedSite(site));
      el.blockerSiteChips.appendChild(chip);
    });
  }

  async function startDesktopBlocker() {
    if (!hasDesktopBlocker()) return;
    const sites = Array.isArray(state.blockedSites) ? state.blockedSites : [];
    if (!state.blockerEnabled || (state.blockedApps.length === 0 && sites.length === 0)) {
      stopDesktopBlocker();
      return;
    }
    const res = await window.sakinaDesktop.startAppBlocker({ apps: state.blockedApps, sites });
    if (res && res.active) {
      el.blockerActiveText.textContent = `الحظر مقفول (${res.count} تطبيق • ${res.sitesCount || 0} موقع) — لا يُرفع إلا بانتهاء الجلسة`;
      el.blockerActivePill.classList.remove("hidden");
    }
  }

  function stopDesktopBlocker() {
    if (!hasDesktopBlocker()) return;
    window.sakinaDesktop.stopAppBlocker();
    el.blockerActivePill.classList.add("hidden");
  }

  function dateObjToKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function ensureMetricBucket(obj, key, includeTaraweeh = false) {
    if (!obj[key]) {
      obj[key] = includeTaraweeh
        ? { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 }
        : { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
    }
    return obj[key];
  }

  function recordWeeklyMetric(field, delta) {
    const today = getTodayKey();
    const monthKey = today.slice(0, 7);
    const yearKey = today.slice(0, 4);

    if (!state.weeklyLog || typeof state.weeklyLog !== "object") state.weeklyLog = {};
    if (!state.monthlyLog || typeof state.monthlyLog !== "object") state.monthlyLog = {};
    if (!state.yearlyLog || typeof state.yearlyLog !== "object") state.yearlyLog = {};
    if (!state.ramadanLog || typeof state.ramadanLog !== "object") state.ramadanLog = {};

    const wBucket = ensureMetricBucket(state.weeklyLog, today, true);
    wBucket[field] = Math.max(0, (wBucket[field] || 0) + delta);

    const mBucket = ensureMetricBucket(state.monthlyLog, monthKey, true);
    mBucket[field] = Math.max(0, (mBucket[field] || 0) + delta);

    const yBucket = ensureMetricBucket(state.yearlyLog, yearKey, true);
    yBucket[field] = Math.max(0, (yBucket[field] || 0) + delta);

    const hijri = getHijriDateParts();
    if (hijri.month === 9 && hijri.year) {
      const rBucket = ensureMetricBucket(state.ramadanLog, String(hijri.year), true);
      rBucket[field] = Math.max(0, (rBucket[field] || 0) + delta);
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 13);
    const cutoffKey = dateObjToKey(cutoff);
    Object.keys(state.weeklyLog).forEach((k) => {
      if (k < cutoffKey) delete state.weeklyLog[k];
    });
    const mKeys = Object.keys(state.monthlyLog).sort();
    while (mKeys.length > 24) {
      delete state.monthlyLog[mKeys.shift()];
    }

    renderWeeklyBarakah();
    if (state.activePage === "stats") renderStatsPage();
  }

  function renderWeeklyBarakah() {
    if (!el.weeklyBarakahText) return;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffKey = dateObjToKey(cutoff);
    let mins = 0, prayers = 0, adhkar = 0;
    Object.entries(state.weeklyLog || {}).forEach(([k, v]) => {
      if (k >= cutoffKey && v) {
        mins += v.focusMins || 0;
        prayers += v.prayers || 0;
        adhkar += v.adhkar || 0;
      }
    });
    el.weeklyBarakahText.textContent = tr(
      `${mins} د مذاكرة • ${prayers} صلاة • ${adhkar} قسم أذكار`,
      `${mins}m study • ${prayers} prayers • ${adhkar} adhkar`
    );
  }

  let activeStatsPeriod = "week";
  const WEEK_DAY_NAMES = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const WEEK_DAY_NAMES_EN = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const MONTH_SHORT_NAMES = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const MONTH_SHORT_NAMES_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function getSatToFriBounds(weeksAgo = 0) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const daysSinceSat = (now.getDay() + 1) % 7;
    const sat = new Date(now);
    sat.setDate(sat.getDate() - daysSinceSat - (weeksAgo * 7));
    const keys = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sat);
      d.setDate(sat.getDate() + i);
      keys.push(dateObjToKey(d));
    }
    return keys;
  }

  function sumMetricKeys(sourceObj, keys) {
    const total = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
    keys.forEach((k) => {
      const v = sourceObj && sourceObj[k];
      if (!v) return;
      Object.keys(total).forEach((f) => {
        total[f] += Number(v[f] || 0);
      });
    });
    return total;
  }

  function hasAnyActivity(t) {
    return (t.focusMins + t.prayers + t.adhkar + t.todosDone + t.wird + t.tasbeeh + (t.taraweeh || 0)) > 0;
  }

  function formatStudyHours(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    if (m < 60) return `${toArabicDigits(m)} د`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${toArabicDigits(h)} س ${toArabicDigits(rem)} د` : `${toArabicDigits(h)} ساعة`;
  }

  function buildDeltaBadge(curVal, prevVal, hasPrev) {
    if (!hasPrev) return { text: "أول فترة تسجيل", cls: "neutral" };
    if (curVal === prevVal) return { text: "مساوٍ للفترة السابقة", cls: "neutral" };
    if (prevVal === 0) return { text: `▲ +${toArabicDigits(curVal)} عن السابق`, cls: "up" };
    const pct = Math.round(((curVal - prevVal) / prevVal) * 100);
    if (pct > 0) return { text: `▲ +${toArabicDigits(pct)}% عن السابق`, cls: "up" };
    return { text: `▼ ${toArabicDigits(Math.abs(pct))}% أقل من السابق`, cls: "down" };
  }

  function computeCompositeScore(t) {
    if (!t || typeof t !== "object") return 0;
    const prayers = Number(t.prayers || 0) || 0;
    const taraweeh = Number(t.taraweeh || 0) || 0;
    const adhkar = Number(t.adhkar || 0) || 0;
    const wird = Number(t.wird || 0) || 0;
    const todosDone = Number(t.todosDone || 0) || 0;
    const focusMins = Number(t.focusMins || 0) || 0;
    const tasbeeh = Number(t.tasbeeh || 0) || 0;
    return (prayers * 4) + (taraweeh * 4) + (adhkar * 3) + (wird * 5) + (todosDone * 3) + Math.round(focusMins / 15) + Math.round(tasbeeh / 33);
  }

  function renderStatsPage() {
    if (!el.statsKpiGrid || !el.statsVerdictCard) return;

    const now = new Date();
    const todayKey = getTodayKey();
    const curMonthKey = todayKey.slice(0, 7);
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}`;
    const curYearKey = todayKey.slice(0, 4);
    const prevYearKey = String(Number(curYearKey) - 1);
    const hijri = getHijriDateParts();

    let curTotals, prevTotals, hasPrev = false;
    let subtitle = "";
    let chartTitle = "";
    let bars = [];

    const dayLabels = isEn() ? WEEK_DAY_NAMES_EN : WEEK_DAY_NAMES;
    const monthLabels = isEn() ? MONTH_SHORT_NAMES_EN : MONTH_SHORT_NAMES;

    if (activeStatsPeriod === "week") {
      const curKeys = getSatToFriBounds(0);
      const prevKeys = getSatToFriBounds(1);
      curTotals = sumMetricKeys(state.weeklyLog, curKeys);
      prevTotals = sumMetricKeys(state.weeklyLog, prevKeys);
      hasPrev = hasAnyActivity(prevTotals);
      subtitle = tr("ملخص الأسبوع الحالي (من السبت إلى الجمعة) ومقارنته بالأسبوع السابق", "Current week summary (Sat–Fri) compared to last week");
      chartTitle = tr("النشاط اليومي (السبت — الجمعة)", "Daily Activity (Sat — Fri)");
      bars = curKeys.map((k, idx) => {
        const v = (state.weeklyLog && state.weeklyLog[k]) || { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
        return { label: dayLabels[idx], score: computeCompositeScore(v), isToday: k === todayKey };
      });
    } else if (activeStatsPeriod === "month") {
      curTotals = sumMetricKeys(state.monthlyLog, [curMonthKey]);
      prevTotals = sumMetricKeys(state.monthlyLog, [prevMonthKey]);
      hasPrev = hasAnyActivity(prevTotals);
      subtitle = tr(
        `إحصائيات شهر ${MONTH_SHORT_NAMES[now.getMonth()]} ${toArabicDigits(now.getFullYear())} مقارنةً بالشهر الماضي`,
        `${MONTH_SHORT_NAMES_EN[now.getMonth()]} ${now.getFullYear()} stats compared to last month`
      );
      chartTitle = tr("تفاصيل إنجازك خلال الشهر", "Monthly Progress Breakdown");
      bars = [
        { label: tr("🕌 صلاة", "🕌 Prayer"), score: curTotals.prayers * 4 },
        { label: tr("📿 أذكار", "📿 Adhkar"), score: curTotals.adhkar * 3 },
        { label: tr("📚 مذاكرة", "📚 Study"), score: Math.round(curTotals.focusMins / 15) },
        { label: tr("✅ مهام", "✅ Tasks"), score: curTotals.todosDone * 3 },
        { label: tr("📖 وِرد", "📖 Wird"), score: curTotals.wird * 5 },
        { label: tr("✨ تسبيح", "✨ Tasbeeh"), score: Math.round(curTotals.tasbeeh / 33) }
      ];
    } else if (activeStatsPeriod === "year") {
      curTotals = sumMetricKeys(state.yearlyLog, [curYearKey]);
      prevTotals = sumMetricKeys(state.yearlyLog, [prevYearKey]);
      hasPrev = hasAnyActivity(prevTotals);
      subtitle = tr(`ملخص عام ${toArabicDigits(now.getFullYear())} بالكامل`, `Full summary for ${now.getFullYear()}`);
      chartTitle = tr("النشاط الشهري خلال السنة", "Monthly Activity This Year");
      bars = monthLabels.map((mName, idx) => {
        const mKey = `${curYearKey}-${String(idx + 1).padStart(2, "0")}`;
        const v = (state.monthlyLog && state.monthlyLog[mKey]) || { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
        return { label: mName, score: computeCompositeScore(v), isToday: mKey === curMonthKey };
      });
    } else {
      const rKeys = Object.keys(state.ramadanLog || {}).sort().reverse();
      const activeRKey = (hijri.month === 9 && hijri.year) ? String(hijri.year) : (rKeys[0] || String(hijri.year || 1448));
      const prevRKey = String(Number(activeRKey) - 1);
      curTotals = sumMetricKeys(state.ramadanLog, [activeRKey]);
      prevTotals = sumMetricKeys(state.ramadanLog, [prevRKey]);
      hasPrev = hasAnyActivity(prevTotals);
      subtitle = tr(`ملخص طاعاتك ومذاكرتك في شهر رمضان ${toArabicDigits(activeRKey)} هـ`, `Worship & study summary for Ramadan ${activeRKey} AH`);
      chartTitle = tr("توازن العبادات والمذاكرة في رمضان", "Ramadan Worship & Study Balance");
      bars = [
        { label: tr("🕌 فروض", "🕌 Fard"), score: curTotals.prayers * 4 },
        { label: tr("🌙 تراويح", "🌙 Taraweeh"), score: (curTotals.taraweeh || 0) * 6 },
        { label: tr("📖 وِرد", "📖 Wird"), score: curTotals.wird * 6 },
        { label: tr("📿 أذكار", "📿 Adhkar"), score: curTotals.adhkar * 3 },
        { label: tr("📚 مذاكرة", "📚 Study"), score: Math.round(curTotals.focusMins / 15) },
        { label: tr("✨ تسبيح", "✨ Tasbeeh"), score: Math.round(curTotals.tasbeeh / 33) }
      ];
    }

    if (el.statsPeriodSubtitle) el.statsPeriodSubtitle.textContent = subtitle;
    if (el.statsChartTitle) el.statsChartTitle.textContent = chartTitle;

    const curScore = computeCompositeScore(curTotals);
    const prevScore = computeCompositeScore(prevTotals);
    el.statsVerdictCard.classList.remove("is-up", "is-down", "is-ramadan");
    if (activeStatsPeriod === "ramadan") {
      el.statsVerdictCard.classList.add("is-ramadan");
      el.statsVerdictIcon.textContent = "🌙";
      if (!hasAnyActivity(curTotals)) {
        el.statsVerdictTitle.textContent = "موسم الخيرات والبركة";
        el.statsVerdictMsg.textContent = "تُحفظ هنا صلواتك والتراويح ووِردك ومذاكرتك تلقائياً طوال أيام رمضان المبارك.";
      } else {
        el.statsVerdictTitle.textContent = "تقبّل الله طاعتكم في رمضان";
        el.statsVerdictMsg.textContent = "رمضان موسم السكينة والقربات — تقبّل الله صيامك وقيامك وتلاوتك، وبارك في جهدك وسعيك.";
      }
    } else if (!hasPrev) {
      el.statsVerdictIcon.textContent = "✦";
      el.statsVerdictTitle.textContent = "بدايةٌ مباركة بإذن الله";
      el.statsVerdictMsg.textContent = "هذا هو سجلك الأول في هذه الفترة، ومع الاستمرار ستظهر لك مقارنة تعينك على الثبات والتقدّم.";
    } else if (curScore >= prevScore * 1.05 && curScore > 0) {
      el.statsVerdictCard.classList.add("is-up");
      el.statsVerdictIcon.textContent = "🌿";
      el.statsVerdictTitle.textContent = "ما شاء الله! تقدّم مبارك";
      el.statsVerdictMsg.textContent = "بارك الله لك في وقتك وسعيك؛ خطواتك هذه الفترة متقدّمة وثابتة — زادك الله بركةً وتوفيقاً.";
    } else if (curScore >= prevScore * 0.85) {
      el.statsVerdictCard.classList.add("is-up");
      el.statsVerdictIcon.textContent = "✦";
      el.statsVerdictTitle.textContent = "ثباتٌ متّزن وجميل";
      el.statsVerdictMsg.textContent = "أداؤك مستمر ومقارب للفترة السابقة؛ وأحبُّ الأعمال إلى الله أدومُها وإن قلّ.";
    } else {
      el.statsVerdictCard.classList.add("is-down");
      el.statsVerdictIcon.textContent = "☁";
      el.statsVerdictTitle.textContent = "فترة فتور عابرة — استعن بالله";
      el.statsVerdictMsg.textContent = "تراجعَ الإنجاز قليلاً عن الفترة الماضية، ولا بأس؛ فالهمّة تفتر ثم تعود. جدّد نيتك وابدأ بخطوة صغيرة اليوم تعوّض ما فات.";
    }

    const metrics = [
      { label: "الصلوات المكتوبة", valStr: `${toArabicDigits(curTotals.prayers)} صلاة`, cur: curTotals.prayers, prev: prevTotals.prayers },
      { label: "ساعات المذاكرة", valStr: formatStudyHours(curTotals.focusMins), cur: curTotals.focusMins, prev: prevTotals.focusMins },
      { label: "أقسام الأذكار", valStr: `${toArabicDigits(curTotals.adhkar)} قسم`, cur: curTotals.adhkar, prev: prevTotals.adhkar },
      { label: "المهام المنجزة", valStr: `${toArabicDigits(curTotals.todosDone)} مهمة`, cur: curTotals.todosDone, prev: prevTotals.todosDone },
      { label: "أيام وِرد القرآن", valStr: `${toArabicDigits(curTotals.wird)} يوم`, cur: curTotals.wird, prev: prevTotals.wird },
      { label: "عداد التسبيح", valStr: `${toArabicDigits(curTotals.tasbeeh)} تسبيحة`, cur: curTotals.tasbeeh, prev: prevTotals.tasbeeh }
    ];
    if (activeStatsPeriod === "ramadan") {
      metrics.splice(1, 0, { label: "صلاة التراويح", valStr: `${toArabicDigits(curTotals.taraweeh || 0)} ليلة`, cur: curTotals.taraweeh || 0, prev: prevTotals.taraweeh || 0 });
    }

    el.statsKpiGrid.innerHTML = "";
    metrics.forEach((m) => {
      const card = document.createElement("div");
      card.className = "stats-kpi-card";
      const delta = buildDeltaBadge(m.cur, m.prev, hasPrev);
      card.innerHTML = `
        <span class="stats-kpi-label">${m.label}</span>
        <strong class="stats-kpi-val">${m.valStr}</strong>
        <span class="stats-kpi-delta ${delta.cls}">${delta.text}</span>
      `;
      el.statsKpiGrid.appendChild(card);
    });

    const maxScore = Math.max(1, ...bars.map((b) => b.score));
    el.statsBars.innerHTML = "";
    bars.forEach((b) => {
      const col = document.createElement("div");
      col.className = `stats-bar-col${b.isToday ? " is-current" : ""}`;
      const pct = b.score > 0 ? Math.max(12, Math.round((b.score / maxScore) * 100)) : 4;
      col.innerHTML = `
        <div class="stats-bar-track">
          <div class="stats-bar-fill${b.score === 0 ? " empty" : ""}" style="height:${pct}%"></div>
        </div>
        <span class="stats-bar-lbl">${b.isToday ? `★ ${b.label}` : b.label}</span>
      `;
      el.statsBars.appendChild(col);
    });
  }

  document.querySelectorAll(".stats-period-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatsPeriod = btn.dataset.period || "week";
      document.querySelectorAll(".stats-period-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderStatsPage();
    });
  });

  function updatePrayerAnchorChip() {
    if (!el.btnPrayerAnchor || !currentTimings || timer.running || focusSessionLocked) {
      if (el.btnPrayerAnchor) el.btnPrayerAnchor.classList.add("hidden");
      return;
    }
    const next = getNextPrayerInfo(currentTimings);
    if (!next) {
      el.btnPrayerAnchor.classList.add("hidden");
      return;
    }
    const minsLeft = Math.floor((next.target - new Date()) / 60000);
    if (minsLeft >= 10 && minsLeft <= 90) {
      const suggested = Math.max(5, minsLeft - 5);
      el.btnPrayerAnchor.textContent = tr(`جلسة قبل ${next.name} (${suggested} د)`, `Session before ${next.name} (${suggested}m)`);
      el.btnPrayerAnchor.dataset.mins = String(suggested);
      el.btnPrayerAnchor.classList.remove("hidden");
    } else {
      el.btnPrayerAnchor.classList.add("hidden");
    }
  }

  function renderWirdState() {
    if (!el.checkWirdDone || !el.wirdStreak) return;
    const today = getTodayKey();
    const dates = Array.isArray(state.wirdDates) ? state.wirdDates : [];
    el.checkWirdDone.checked = dates.includes(today);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
    const last7 = dates.filter((d) => d >= cutoffKey).length;
    el.wirdStreak.textContent = last7 > 0 ? tr(`(${last7}/7 أيام)`, `(${last7}/7 days)`) : "";
  }

  el.btnPrayerAnchor.addEventListener("click", () => {
    const mins = parseInt(el.btnPrayerAnchor.dataset.mins, 10);
    if (!mins || focusSessionLocked) return;
    el.inputFocusMins.value = String(mins);
    applyDurationInputs();
    setTimerMode("focus", false);
    showToast(
      tr("تم ضبط الجلسة", "Session Scheduled"),
      tr(`ستنتهي قبل صلاة ${getNextPrayerInfo(currentTimings)?.name || ""} بـ 5 دقائق.`, `Ends 5 minutes before ${getNextPrayerInfo(currentTimings)?.name || "prayer"}.`)
    );
  });

  if (el.btnRamadanJuz) {
    el.btnRamadanJuz.addEventListener("click", () => {
      const juz = Math.min(30, Math.max(1, Number(el.btnRamadanJuz.dataset.juz) || 1));
      const startPage = JUZ_START_PAGES[juz - 1] || 1;
      loadMushafPage(startPage);
      showToast(
        tr(`جزء اليوم — الجزء ${toArabicDigits(juz)}`, `Today's Juz — Juz ${juz}`),
        tr(`تم الانتقال إلى صفحة ${toArabicDigits(startPage)} من المصحف.`, `Navigated to Mushaf page ${startPage}.`)
      );
    });
  }

  el.checkWirdDone.addEventListener("change", () => {
    const today = getTodayKey();
    if (!Array.isArray(state.wirdDates)) state.wirdDates = [];
    if (el.checkWirdDone.checked) {
      if (!state.wirdDates.includes(today)) {
        state.wirdDates.push(today);
        recordWeeklyMetric("wird", 1);
      }
      showToast("مبارك! تقبّل الله وِردك", "أتممت وِرد القرآن اليوم — بارك الله لك في وقتك وعلمك 🌿");
      sendBrowserNotification("مبارك! أتممت وِرد اليوم", "تقبّل الله منك وبارك في علمك.");
    } else {
      if (state.wirdDates.includes(today)) {
        recordWeeklyMetric("wird", -1);
      }
      state.wirdDates = state.wirdDates.filter((d) => d !== today);
    }
    saveState();
    renderWirdState();
  });

  // ---------------------------
  // Init
  // ---------------------------
  function init() {
    const splash = document.getElementById("splash-screen");
    if (splash) {
      setTimeout(() => {
        splash.classList.add("fade-out");
      }, 320);
    }
    applyTheme(state.theme);
    applyMushafFontSize();
    updateBookmarkButton();
    el.inputFocusMins.value = state.focusMins;
    el.inputBreakMins.value = state.breakMins;
    el.inputLongBreakMins.value = state.longBreakMins || 15;
    if (el.inputFlowMinMins) el.inputFlowMinMins.value = state.flowMinMins || 20;
    el.studyNoteInput.value = state.studyNote || "";
    if (el.tomorrowPriorityInput) {
      el.tomorrowPriorityInput.value = state.tomorrowPriority || "";
    }
    renderPinnedTask();
    renderCycleDots();
    el.toggleAlarm.checked = state.alarmEnabled;
    el.toggleAutoNext.checked = state.autoNext;
    el.toggleQuranLoop.checked = state.quranLoop;
    if (el.toggleQuranAutoNext) el.toggleQuranAutoNext.checked = state.quranAutoNext !== false;
    el.quranVolume.value = state.quranVolume;
    syncCitySelectUI();
    applyLanguage(state.lang || "ar");
    el.checkDuha.checked = Boolean(state.sunnahDone.duha);
    if (el.checkShaf) el.checkShaf.checked = Boolean(state.sunnahDone.shaf);
    el.checkWitr.checked = Boolean(state.sunnahDone.witr);
    if (el.checkTaraweeh) el.checkTaraweeh.checked = Boolean(state.sunnahDone.taraweeh);
    updateRamadanUI();
    el.togglePrayerAlert.checked = state.prayerAlertEnabled !== false;
    if (el.togglePrePrayerAlert) el.togglePrePrayerAlert.checked = state.prePrayerAlertEnabled !== false;

    if (window.sakinaDesktop && typeof window.sakinaDesktop.getAutoStart === "function") {
      el.desktopAutostartRow.classList.remove("hidden");
      window.sakinaDesktop.getAutoStart().then((enabled) => {
        el.toggleAutostart.checked = Boolean(enabled);
      });
      el.toggleAutostart.addEventListener("change", async () => {
        const res = await window.sakinaDesktop.setAutoStart(el.toggleAutostart.checked);
        showToast(
          res ? "تم تفعيل التشغيل التلقائي" : "تم إيقاف التشغيل التلقائي",
          res ? "سيعمل التطبيق في الخلفية مع فتح الويندوز لتصلك تنبيهات الأذان." : "لن يفتح التطبيق تلقائياً عند تشغيل الجهاز."
        );
      });
    }

    el.btnExportData.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sakina-backup-${getTodayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("تم تصدير النسخة الاحتياطية", "تم حفظ ملف بياناتك بنجاح.");
    });

    el.btnImportData.addEventListener("click", () => {
      el.inputImportFile.click();
    });

    el.inputImportFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup");

        const doMerge = window.confirm(
          tr(
            "اضغط OK لـ (دمج ذكي) يجمع مهامك وإحصائياتك بين الموبايل واللابتوب دون مسح الحالي،\nأو Cancel للاستبدال الكامل بالنسخة.",
            "Click OK for Smart Merge (combines tasks, stats & Quran wird between phone & laptop),\nor Cancel for Full Replace."
          )
        );

        if (doMerge) {
          const mergeNum = (a, b) => Math.max(Number(a || 0), Number(b || 0));
          const mergeBuckets = (curObj, inObj) => {
            const out = Object.assign({}, curObj || {});
            Object.entries(inObj || {}).forEach(([k, v]) => {
              if (!v || typeof v !== "object") return;
              if (!out[k]) {
                out[k] = Object.assign({}, v);
              } else {
                const merged = Object.assign({}, out[k]);
                ["focusMins", "prayers", "taraweeh", "adhkar", "todosDone", "wird", "tasbeeh"].forEach((f) => {
                  merged[f] = mergeNum(out[k][f], v[f]);
                });
                out[k] = merged;
              }
            });
            return out;
          };

          const existingTodos = Array.isArray(state.todos) ? state.todos : [];
          const incomingTodos = Array.isArray(parsed.todos) ? parsed.todos : [];
          const seenTodoKeys = new Set(existingTodos.map((t) => `${t.id}|${(t.text || "").trim()}`));
          const mergedTodos = existingTodos.slice();
          incomingTodos.forEach((t) => {
            const key = `${t.id}|${(t.text || "").trim()}`;
            if (!seenTodoKeys.has(key)) {
              seenTodoKeys.add(key);
              mergedTodos.push(t);
            }
          });

          const mergedWird = Array.from(new Set([...(state.wirdDates || []), ...(parsed.wirdDates || [])])).sort();
          state.todos = mergedTodos;
          state.wirdDates = mergedWird;
          state.weeklyLog = mergeBuckets(state.weeklyLog, parsed.weeklyLog);
          state.monthlyLog = mergeBuckets(state.monthlyLog, parsed.monthlyLog);
          state.yearlyLog = mergeBuckets(state.yearlyLog, parsed.yearlyLog);
          state.ramadanLog = mergeBuckets(state.ramadanLog, parsed.ramadanLog);
          state.sessionsCount = mergeNum(state.sessionsCount, parsed.sessionsCount);
          state.focusMinutes = mergeNum(state.focusMinutes, parsed.focusMinutes);
          state.tasbeehTotal = mergeNum(state.tasbeehTotal, parsed.tasbeehTotal);
          if (parsed.mushafBookmark && !state.mushafBookmark) state.mushafBookmark = parsed.mushafBookmark;
          if (parsed.studyNote && !state.studyNote) state.studyNote = parsed.studyNote;
          saveState();
          showToast(
            tr("تم الدمج الذكي بنجاح", "Smart Merge Complete"),
            tr("تم دمج المهام والإحصائيات ووِرد القرآن بدون فقدان أي بيانات.", "Tasks, stats, and Quran wird merged safely.")
          );
        } else {
          Object.assign(state, defaultState(), parsed);
          saveState();
          showToast(
            tr("تم استيراد البيانات", "Backup Imported"),
            tr("تمت استعادة مهامك ووردك وإعداداتك بنجاح.", "Your tasks, wird, and settings were restored.")
          );
        }
        setTimeout(() => location.reload(), 650);
      } catch {
        showToast(
          tr("تعذر الاستيراد", "Import Failed"),
          tr("تأكد من اختيار ملف نسخة احتياطية صحيح (.json).", "Please select a valid Sakina backup (.json) file.")
        );
      }
      el.inputImportFile.value = "";
    });

    if (hasDesktopBlocker()) {
      el.btnToggleBlocker.classList.remove("hidden");
      el.toggleBlockerEnabled.checked = state.blockerEnabled !== false;
      renderBlockerUI();

      el.btnToggleBlocker.addEventListener("click", () => {
        const hidden = el.blockerPanel.classList.toggle("hidden");
        el.btnToggleBlocker.setAttribute("aria-expanded", String(!hidden));
      });

      el.toggleBlockerEnabled.addEventListener("change", () => {
        if (focusSessionLocked) {
          el.toggleBlockerEnabled.checked = true;
          return;
        }
        state.blockerEnabled = el.toggleBlockerEnabled.checked;
        saveState();
      });

      el.btnScanApps.addEventListener("click", async () => {
        el.btnScanApps.textContent = "جاري الفحص...";
        const apps = await window.sakinaDesktop.listRunningApps();
        el.btnScanApps.textContent = "فحص التطبيقات المفتوحة الآن";
        el.blockerRunningList.classList.remove("hidden");
        el.blockerRunningList.innerHTML = "";
        if (!apps || apps.length === 0) {
          el.blockerRunningList.innerHTML = '<span class="muted-text">لا توجد تطبيقات أخرى مفتوحة حالياً.</span>';
          return;
        }
        apps.forEach((appItem) => {
          const selected = state.blockedApps.includes(appItem.exe);
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = `blocker-chip${selected ? " selected" : ""}`;
          chip.textContent = selected ? `✓ ${appItem.label}` : `+ ${appItem.label}`;
          chip.title = appItem.title || appItem.exe;
          chip.addEventListener("click", () => {
            toggleBlockedApp(appItem.exe);
            const nowSel = state.blockedApps.includes(appItem.exe);
            chip.classList.toggle("selected", nowSel);
            chip.textContent = nowSel ? `✓ ${appItem.label}` : `+ ${appItem.label}`;
          });
          el.blockerRunningList.appendChild(chip);
        });
      });

      el.btnPickExe.addEventListener("click", async () => {
        const picked = await window.sakinaDesktop.pickAppExe();
        if (picked && picked.exe) {
          toggleBlockedApp(picked.exe, true);
        }
      });

      el.blockerCustomForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = el.inputCustomExe.value.trim();
        if (!val) return;
        toggleBlockedApp(val, true);
        el.inputCustomExe.value = "";
      });

      el.blockerSiteForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = el.inputCustomSite.value.trim();
        if (!val) return;
        toggleBlockedSite(val, true);
        el.inputCustomSite.value = "";
      });

      if (typeof window.sakinaDesktop.onAppBlocked === "function") {
        window.sakinaDesktop.onAppBlocked((exeName) => {
          showToast("تم حظر التطبيق أثناء المذاكرة", `تم إغلاق ${getAppLabel(exeName)} لمساعدتك على التركيز.`);
        });
      }
      if (typeof window.sakinaDesktop.onCloseBlocked === "function") {
        window.sakinaDesktop.onCloseBlocked(() => {
          showToast("الجلسة مقفولة للتركيز", "لا يمكن إغلاق التطبيق حتى تنتهي جلسة المذاكرة.");
        });
      }
    }

    if (hasAndroidBridge()) {
      el.androidLockSettingRow.classList.remove("hidden");
      if (el.selectAndroidLockMode) {
        el.selectAndroidLockMode.value = getAndroidLockMode();
        el.selectAndroidLockMode.addEventListener("change", () => {
          if (focusSessionLocked) {
            el.selectAndroidLockMode.value = getAndroidLockMode();
            return;
          }
          const nextMode = el.selectAndroidLockMode.value;
          state.androidLockMode = nextMode;
          state.androidLockEnabled = nextMode !== "none";
          saveState();
          refreshAndroidPermissionsUI();
        });
      }

      renderAndroidSelectiveAppsUI();
      refreshAndroidPermissionsUI();

      if (el.btnAndroidOverlayPerm) {
        el.btnAndroidOverlayPerm.addEventListener("click", () => {
          if (typeof window.SakinaAndroid.requestOverlayPermission === "function") {
            window.SakinaAndroid.requestOverlayPermission();
          }
        });
      }
      if (el.btnAndroidUsagePerm) {
        el.btnAndroidUsagePerm.addEventListener("click", () => {
          if (typeof window.SakinaAndroid.requestUsageAccessPermission === "function") {
            window.SakinaAndroid.requestUsageAccessPermission();
          }
        });
      }
      if (el.btnAndroidScanApps && typeof window.SakinaAndroid.listInstalledApps === "function") {
        el.btnAndroidScanApps.addEventListener("click", () => {
          if (!el.androidInstalledAppsList) return;
          const wasHidden = el.androidInstalledAppsList.classList.contains("hidden");
          if (!wasHidden) {
            el.androidInstalledAppsList.classList.add("hidden");
            return;
          }
          try {
            const apps = JSON.parse(window.SakinaAndroid.listInstalledApps() || "[]");
            el.androidInstalledAppsList.innerHTML = "";
            el.androidInstalledAppsList.classList.remove("hidden");
            if (!Array.isArray(apps) || apps.length === 0) {
              el.androidInstalledAppsList.innerHTML = '<span class="muted-text">لم يتم العثور على تطبيقات.</span>';
              return;
            }
            apps.forEach((appItem) => {
              const selected = Array.isArray(state.androidBlockedPackages) && state.androidBlockedPackages.includes(appItem.pkg);
              const chip = document.createElement("button");
              chip.type = "button";
              chip.className = `blocker-chip${selected ? " selected" : ""}`;
              chip.textContent = selected ? `✓ ${appItem.label}` : appItem.label;
              chip.addEventListener("click", () => {
                if (focusSessionLocked) return;
                if (!Array.isArray(state.androidBlockedPackages)) state.androidBlockedPackages = [];
                if (state.androidBlockedPackages.includes(appItem.pkg)) {
                  state.androidBlockedPackages = state.androidBlockedPackages.filter((x) => x !== appItem.pkg);
                } else {
                  state.androidBlockedPackages.push(appItem.pkg);
                }
                saveState();
                renderAndroidSelectiveAppsUI();
                chip.classList.toggle("selected");
                chip.textContent = state.androidBlockedPackages.includes(appItem.pkg) ? `✓ ${appItem.label}` : appItem.label;
              });
              el.androidInstalledAppsList.appendChild(chip);
            });
          } catch {
            // ignore
          }
        });
      }
      document.addEventListener("visibilitychange", refreshAndroidPermissionsUI);
      window.addEventListener("focus", refreshAndroidPermissionsUI);
    }

    if (window.sakinaDesktop && typeof window.sakinaDesktop.toggleAlwaysOnTop === "function") {
      el.btnAlwaysTop.classList.remove("hidden");
      el.btnAlwaysTop.addEventListener("click", async () => {
        const pinned = await window.sakinaDesktop.toggleAlwaysOnTop();
        el.btnAlwaysTop.classList.toggle("active-pin", Boolean(pinned));
      });
    }

    if (window.sakinaDesktop && typeof window.sakinaDesktop.onFullScreenChanged === "function") {
      window.sakinaDesktop.onFullScreenChanged((isFs) => {
        syncFullscreenIcon(Boolean(isFs));
        if (!isFs && timerEnteredOsFs && document.body.classList.contains("timer-fullscreen")) {
          timerEnteredOsFs = false;
          setTimerFullscreen(false, false);
        }
      });
      window.sakinaDesktop.getFullScreen().then((isFs) => syncFullscreenIcon(Boolean(isFs)));
    }

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (state.activePage !== "study") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (timer.running) pauseTimer();
        else startTimer();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        const next = !document.body.classList.contains("timer-fullscreen");
        setTimerFullscreen(next, true);
      }
    });

    setTimerMode("focus", false);
    loadAllSurahs();
    refreshOfflineStatus().then(updateQuranUI);
    refreshMushafOfflineButton();
    renderTodos();
    renderNiyyahQuote();
    selectTimeAppropriateAdhkar();
    renderAdhkar();
    renderWirdState();
    renderWeeklyBarakah();
    updateDailySummary();
    switchPage(state.activePage);
    fetchPrayerTimes(false).then(() => {
      updateKahfReminder();
      checkMorningAsrReset();
      updatePrayerAnchorChip();
    });
    updateKahfReminder();

    setInterval(() => {
      checkDayRollover();
      updateKahfReminder();
      updatePrayerAnchorChip();
    }, 15000);
    window.addEventListener("online", () => {
      fetchPrayerTimes(true).then(updateKahfReminder);
    });

    setupTodoHeightSync();
    setupFirstRunWelcome();
  }

  function applyLanguage(lang) {
    state.lang = lang === "en" ? "en" : "ar";
    if (window.SakinaAndroid && typeof window.SakinaAndroid.setLanguage === "function") {
      window.SakinaAndroid.setLanguage(state.lang);
    }
    if (I18N && typeof I18N.applyStatic === "function") {
      I18N.applyStatic(state.lang);
    }
    if (window.SAKINA_NOTES && typeof window.SAKINA_NOTES.refreshLang === "function") {
      window.SAKINA_NOTES.refreshLang();
    }
    if (el.btnLang) {
      el.btnLang.textContent = state.lang === "en" ? "عربي" : "EN";
    }
    renderReciterOptions();
    updateQuranUI();
    renderTimer();
    renderPinnedTask();
    renderTodos();
    renderNiyyahQuote();
    renderAdhkar();
    renderWirdState();
    renderWeeklyBarakah();
    updateDailySummary();
    updateRamadanUI();
    updateKahfReminder();
    updatePrayerAnchorChip();
    if (state.activePage === "stats") renderStatsPage();
    if (currentTimings) {
      renderPrayers(currentTimings, formatHijriHeader(state.prayerCache && state.prayerCache.hijriData, state.prayerCache && state.prayerCache.locationLabel || ""));
    }
    if (el.mushafBottomPageLabel && state.mushafPage) {
      const p = Number(state.mushafPage) || 1;
      el.mushafBottomPageLabel.textContent = isEn() ? `${p} / 604` : `${toArabicDigits(p)} / ٦٠٤`;
    }
    saveState();
  }

  function setupFirstRunWelcome() {
    const modal = $("welcome-modal");
    const citySel = $("welcome-city-select");
    const startBtn = $("btn-welcome-start");
    const langArBtn = $("btn-welcome-lang-ar");
    const langEnBtn = $("btn-welcome-lang-en");
    if (!modal || !citySel || !startBtn || state.welcomeShownV2) return;

    const syncWelcomeLangBtns = () => {
      if (langArBtn) langArBtn.classList.toggle("active", state.lang !== "en");
      if (langEnBtn) langEnBtn.classList.toggle("active", state.lang === "en");
    };

    if (langArBtn) {
      langArBtn.addEventListener("click", () => {
        applyLanguage("ar");
        syncWelcomeLangBtns();
        if (el.selectCity) {
          citySel.innerHTML = el.selectCity.innerHTML;
          citySel.value = state.city || "Cairo,Egypt";
        }
      });
    }
    if (langEnBtn) {
      langEnBtn.addEventListener("click", () => {
        applyLanguage("en");
        syncWelcomeLangBtns();
        if (el.selectCity) {
          citySel.innerHTML = el.selectCity.innerHTML;
          citySel.value = state.city || "Cairo,Egypt";
        }
      });
    }

    if (el.selectCity) {
      citySel.innerHTML = el.selectCity.innerHTML;
      citySel.value = state.city || "Cairo,Egypt";
    }
    syncWelcomeLangBtns();
    setTimeout(() => {
      modal.classList.remove("hidden");
    }, 360);

    startBtn.addEventListener("click", () => {
      const chosenCity = citySel.value;
      state.onboarded = true;
      state.welcomeShownV2 = true;
      if (chosenCity && chosenCity !== state.city) {
        state.city = chosenCity;
        syncCitySelectUI();
        fetchPrayerTimes(true);
      }
      saveState();
      modal.classList.add("hidden");
    });
  }

  function setupTodoHeightSync() {
    const primary = document.querySelector(".study-primary");
    const todoCard = $("todo-section");
    if (!primary || !todoCard) return;
    const sync = () => {
      if (window.innerWidth > 720 && state.activePage === "study" && !document.body.classList.contains("deep-focus")) {
        const h = primary.offsetHeight;
        if (h > 440) {
          todoCard.style.maxHeight = `${h}px`;
        }
      } else {
        todoCard.style.maxHeight = "";
      }
    };
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(sync).observe(primary);
    }
    window.addEventListener("resize", sync);
    setTimeout(sync, 60);
  }

  // ---------------------------
  // Qibla Compass
  // ---------------------------
  const PRESET_CITY_COORDS = {
    "Cairo,Egypt": { lat: 30.0444, lng: 31.2357 },
    "Alexandria,Egypt": { lat: 31.2001, lng: 29.9187 },
    "Giza,Egypt": { lat: 30.0131, lng: 31.2089 },
    "Mansoura,Egypt": { lat: 31.0409, lng: 31.3785 },
    "Tanta,Egypt": { lat: 30.7865, lng: 31.0004 },
    "Asyut,Egypt": { lat: 27.1809, lng: 31.1837 },
    "Makkah,Saudi Arabia": { lat: 21.3891, lng: 39.8579 },
    "Madinah,Saudi Arabia": { lat: 24.5247, lng: 39.5692 },
    "Riyadh,Saudi Arabia": { lat: 24.7136, lng: 46.6753 },
    "Jeddah,Saudi Arabia": { lat: 21.4858, lng: 39.1925 },
    "Dubai,United Arab Emirates": { lat: 25.2048, lng: 55.2708 },
    "Doha,Qatar": { lat: 25.2854, lng: 51.5310 },
    "Kuwait,Kuwait": { lat: 29.3759, lng: 47.9774 },
    "Amman,Jordan": { lat: 31.9454, lng: 35.9284 },
    "Casablanca,Morocco": { lat: 33.5731, lng: -7.5898 },
    "Istanbul,Turkey": { lat: 41.0082, lng: 28.9784 },
    "London,United Kingdom": { lat: 51.5074, lng: -0.1278 },
    "Paris,France": { lat: 48.8566, lng: 2.3522 },
    "Berlin,Germany": { lat: 52.5200, lng: 13.4050 },
    "New York,United States": { lat: 40.7128, lng: -74.0060 },
    "Toronto,Canada": { lat: 43.6532, lng: -79.3832 },
    "Kuala Lumpur,Malaysia": { lat: 3.1390, lng: 101.6869 },
    "Jakarta,Indonesia": { lat: -6.2088, lng: 106.8456 }
  };

  function computeQiblaBearing(lat, lng) {
    const kLat = (21.422487 * Math.PI) / 180;
    const kLng = (39.826206 * Math.PI) / 180;
    const uLat = (lat * Math.PI) / 180;
    const uLng = (lng * Math.PI) / 180;
    const dLng = kLng - uLng;
    const y = Math.sin(dLng);
    const x = Math.cos(uLat) * Math.tan(kLat) - Math.sin(uLat) * Math.cos(dLng);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  let activeQiblaBearing = 136;
  let webCompassHandler = null;

  function updateCompassHeading(headingDeg) {
    const dial = $("qibla-dial");
    const arm = $("qibla-kaaba-arm");
    const stage = document.querySelector(".qibla-compass-stage");
    const statusPill = $("qibla-status-pill");
    if (!dial || !arm || !stage || !statusPill) return;

    arm.style.transform = `rotate(${activeQiblaBearing.toFixed(1)}deg)`;
    dial.style.transform = `rotate(${(-headingDeg).toFixed(1)}deg)`;

    let diff = Math.abs(((activeQiblaBearing - headingDeg + 540) % 360) - 180);
    const aligned = diff <= 10;
    stage.classList.toggle("is-aligned", aligned);
    statusPill.classList.toggle("is-aligned", aligned);
    statusPill.textContent = aligned
      ? tr("✓ أنت باتجاه القبلة الآن", "✓ Facing Qibla")
      : tr("أدِر الهاتف حتى تطابق 🕋 السهم العلوي", "Rotate phone until 🕋 aligns with ▲");
  }

  async function openQiblaModal() {
    const modal = $("qibla-modal");
    const locEl = $("qibla-location-label");
    const readout = $("qibla-angle-readout");
    if (!modal) return;

    let coords = (state.prayerCache && state.prayerCache.coords) || PRESET_CITY_COORDS[state.city] || null;
    if (!coords && state.city === "auto") {
      try {
        const loc = await resolveAutoLocation();
        coords = { lat: loc.lat, lng: loc.lng };
      } catch {
        // fallback below
      }
    }
    if (!coords) coords = { lat: 30.0444, lng: 31.2357 };

    activeQiblaBearing = computeQiblaBearing(coords.lat, coords.lng);
    const bearingInt = Math.round(activeQiblaBearing);
    if (locEl) {
      const cityLbl = (state.prayerCache && state.prayerCache.locationLabel) ||
        (el.selectCity && el.selectCity.options[el.selectCity.selectedIndex] ? el.selectCity.options[el.selectCity.selectedIndex].textContent : state.city);
      locEl.textContent = cityLbl;
    }
    if (readout) {
      readout.textContent = tr(`زاوية القبلة: ${toArabicDigits(bearingInt)}°`, `Qibla Bearing: ${bearingInt}°`);
    }

    updateCompassHeading(0);
    modal.classList.remove("hidden");

    window.onSakinaCompassHeading = (deg) => {
      if (!modal.classList.contains("hidden")) updateCompassHeading(Number(deg) || 0);
    };

    if (window.SakinaAndroid && typeof window.SakinaAndroid.startCompass === "function") {
      window.SakinaAndroid.startCompass();
    } else if ("DeviceOrientationEvent" in window) {
      webCompassHandler = (ev) => {
        const h = typeof ev.webkitCompassHeading === "number"
          ? ev.webkitCompassHeading
          : (typeof ev.alpha === "number" ? (360 - ev.alpha) % 360 : null);
        if (h !== null && !modal.classList.contains("hidden")) updateCompassHeading(h);
      };
      window.addEventListener("deviceorientationabsolute", webCompassHandler, true);
      window.addEventListener("deviceorientation", webCompassHandler, true);
    }
  }

  function closeQiblaModal() {
    const modal = $("qibla-modal");
    if (modal) modal.classList.add("hidden");
    if (window.SakinaAndroid && typeof window.SakinaAndroid.stopCompass === "function") {
      window.SakinaAndroid.stopCompass();
    }
    if (webCompassHandler) {
      window.removeEventListener("deviceorientationabsolute", webCompassHandler, true);
      window.removeEventListener("deviceorientation", webCompassHandler, true);
      webCompassHandler = null;
    }
  }

  if (el.btnOpenQibla) {
    el.btnOpenQibla.addEventListener("click", openQiblaModal);
  }
  const btnCloseQibla = $("btn-close-qibla");
  if (btnCloseQibla) {
    btnCloseQibla.addEventListener("click", closeQiblaModal);
  }
  const qiblaModalEl = $("qibla-modal");
  if (qiblaModalEl) {
    qiblaModalEl.addEventListener("click", (e) => {
      if (e.target === qiblaModalEl) closeQiblaModal();
    });
  }

  init();
})();
