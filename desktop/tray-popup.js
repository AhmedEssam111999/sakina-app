(function () {
  "use strict";

  const STORAGE_KEY = "sakina_app_v1";
  const PRAYER_LABELS = [
    { key: "Fajr", name: "الفجر", obligatory: true },
    { key: "Sunrise", name: "الشروق", obligatory: false },
    { key: "Dhuhr", name: "الظهر", obligatory: true },
    { key: "Asr", name: "العصر", obligatory: true },
    { key: "Maghrib", name: "المغرب", obligatory: true },
    { key: "Isha", name: "العشاء", obligatory: true }
  ];

  const elNextName = document.getElementById("popup-next-name");
  const elCountdown = document.getElementById("popup-countdown");
  const elSessionBtn = document.getElementById("btn-session-before-prayer");
  const elPinnedWrap = document.getElementById("popup-pinned-wrap");
  const elPinnedDone = document.getElementById("btn-popup-pinned-done");
  const elPinnedText = document.getElementById("popup-pinned-text");
  const elList = document.getElementById("popup-prayers-list");
  const elOpenMain = document.getElementById("btn-open-main");
  const elKahfBtn = document.getElementById("btn-popup-kahf");
  const elKahfLabel = document.getElementById("popup-kahf-label");
  const elAdhkarBtn = document.getElementById("btn-popup-adhkar");
  const elAdhkarLabel = document.getElementById("popup-adhkar-label");
  const elAdhkarStatus = document.getElementById("popup-adhkar-status");
  const elHeaderTitle = document.getElementById("popup-header-title");
  const elPanesWrap = document.getElementById("popup-panes-wrap");
  const elTabPrayers = document.getElementById("ptab-prayers");
  const elTabTasbeeh = document.getElementById("ptab-tasbeeh");
  const elPanePrayers = document.getElementById("popup-pane-prayers");
  const elPaneTasbeeh = document.getElementById("popup-pane-tasbeeh");
  const elTasbeehPhrases = document.getElementById("tasbeeh-phrases");
  const elTasbeehTargets = document.getElementById("tasbeeh-target-pills");
  const elTasbeehTap = document.getElementById("btn-tasbeeh-tap");
  const elTasbeehPhraseTitle = document.getElementById("tasbeeh-phrase-title");
  const elTasbeehCount = document.getElementById("tasbeeh-count-num");
  const elTasbeehGoal = document.getElementById("tasbeeh-goal-label");
  const elTasbeehFill = document.getElementById("tasbeeh-progress-fill");
  const elTasbeehTodayTotal = document.getElementById("tasbeeh-today-total");
  const elTasbeehReset = document.getElementById("btn-tasbeeh-reset");

  const I18N = window.SAKINA_I18N || { PRAYER_NAMES_EN: {}, RECITER_NAMES_EN: {} };
  const isEn = (st) => ((st || loadState()).lang === "en");
  const tr = (st, arText, enText) => (isEn(st) ? enText : arText);

  const TASBEEH_PHRASES = [
    { key: "subhan", label: "سبحان الله", en: "SubhanAllah" },
    { key: "hamd", label: "الحمد لله", en: "Alhamdulillah" },
    { key: "akbar", label: "الله أكبر", en: "Allahu Akbar" },
    { key: "istighfar", label: "أستغفر الله", en: "Astaghfirullah" },
    { key: "salawat", label: "اللهم صلِّ على محمد ﷺ", en: "Salawat ﷺ" },
    { key: "tahlil", label: "لا إله إلا الله", en: "La ilaha illallah" }
  ];
  let activePopupTab = "prayers";
  let fixedPopupHeight = 0;

  // Quran mini-player elements
  const elReciterPicker = document.getElementById("qp-reciter-picker");
  const elReciterBtn = document.getElementById("qp-reciter-btn");
  const elReciterName = document.getElementById("qp-reciter-name");
  const elReciterPopover = document.getElementById("qp-reciter-popover");
  const elReciterSearch = document.getElementById("qp-reciter-search");
  const elReciterList = document.getElementById("qp-reciter-list");
  const elSurahSelect = document.getElementById("popup-quran-surah");
  const elPrevSurah = document.getElementById("qp-prev-surah");
  const elNextSurah = document.getElementById("qp-next-surah");
  const elBack15 = document.getElementById("qp-back-15");
  const elFwd15 = document.getElementById("qp-fwd-15");
  const elTogglePlay = document.getElementById("qp-toggle-play");
  const elSeekRow = document.getElementById("qp-seek-row");
  const elCurrTime = document.getElementById("qp-current-time");
  const elDuration = document.getElementById("qp-duration");
  const elSeek = document.getElementById("qp-seek");
  const elVolume = document.getElementById("qp-volume");
  const elAutoNext = document.getElementById("qp-auto-next");
  const elLoop = document.getElementById("qp-loop");

  let activeAdhkarKey = "morning";
  let suggestedSessionMins = null;
  let surahOptionsPopulatedCount = 0;
  let liveStatus = {
    timerRunning: false,
    timerMode: "focus",
    displaySeconds: 0,
    quranPlaying: false,
    quranSurahName: "",
    reciter: "alafasy",
    surah: 67,
    quranVolume: 40,
    quranLoop: false,
    quranAutoNext: true,
    quranCurrentTime: 0,
    quranDuration: 0,
    surahsList: null
  };

  function sendQuranCmd(cmd) {
    if (window.sakinaPopup && typeof window.sakinaPopup.sendQuranCommand === "function") {
      window.sakinaPopup.sendQuranCommand(cmd);
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function formatMMSS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec || 0));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function parseTime24ToTodayDate(timeStr) {
    const clean = String(timeStr || "").split(" ")[0];
    const [hStr, mStr] = clean.split(":");
    const d = new Date();
    d.setHours(parseInt(hStr, 10), parseInt(mStr, 10), 0, 0);
    return d;
  }

  function formatTime12Arabic(timeStr, en = false) {
    const clean = String(timeStr || "").split(" ")[0];
    const [hStr, mStr] = clean.split(":");
    let h = parseInt(hStr, 10);
    const period = en ? (h >= 12 ? "PM" : "AM") : (h >= 12 ? "م" : "ص");
    h = h % 12 || 12;
    return `${h}:${mStr} ${period}`;
  }

  function getNextPrayerInfo(timings, en = false) {
    if (!timings) return null;
    const now = new Date();
    const candidates = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    for (const key of candidates) {
      if (!timings[key]) continue;
      const target = parseTime24ToTodayDate(timings[key]);
      if (target > now) {
        const meta = PRAYER_LABELS.find((p) => p.key === key);
        const name = (en && I18N.PRAYER_NAMES_EN[key]) || meta.name;
        return { key, name, target };
      }
    }
    if (!timings.Fajr) return null;
    const tomorrowFajr = parseTime24ToTodayDate(timings.Fajr);
    tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
    return { key: "Fajr", name: en ? "Fajr" : "الفجر", target: tomorrowFajr };
  }

  function getTimings(state) {
    if (state && state.prayerCache && state.prayerCache.timings) {
      return state.prayerCache.timings;
    }
    return null;
  }

  function getKahfWindowState(timings, en = false) {
    const now = new Date();
    const day = now.getDay();
    let maghribToday = new Date(now);
    if (timings && timings.Maghrib) {
      maghribToday = parseTime24ToTodayDate(timings.Maghrib);
    } else {
      maghribToday.setHours(17, 30, 0, 0);
    }
    if (day === 4 && now >= maghribToday) {
      const fri = new Date(now);
      fri.setDate(fri.getDate() + 1);
      const key = `${fri.getFullYear()}-${String(fri.getMonth() + 1).padStart(2, "0")}-${String(fri.getDate()).padStart(2, "0")}`;
      return { active: true, label: en ? "Friday Night — Surah Al-Kahf" : "ليلة الجمعة — سورة الكهف", fridayKey: key };
    }
    if (day === 5 && now < maghribToday) {
      const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      return { active: true, label: en ? "Friday — Surah Al-Kahf" : "يوم الجمعة — سورة الكهف", fridayKey: key };
    }
    return { active: false, label: "", fridayKey: null };
  }

  function populateSurahOptions(en = false) {
    const list = (Array.isArray(liveStatus.surahsList) && liveStatus.surahsList.length > 0)
      ? liveStatus.surahsList
      : ((window.APP_DATA && window.APP_DATA.popularSurahs) || []);
    if (list.length === 0) return;
    if (surahOptionsPopulatedCount !== list.length || elSurahSelect.dataset.lang !== (en ? "en" : "ar")) {
      elSurahSelect.innerHTML = "";
      list.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = String(s.number);
        opt.textContent = en ? `${s.number}. ${s.englishName || s.name}` : `${s.number}. سورة ${s.name}`;
        elSurahSelect.appendChild(opt);
      });
      surahOptionsPopulatedCount = list.length;
      elSurahSelect.dataset.lang = en ? "en" : "ar";
    }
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

  function renderPopupReciters(filterQuery = "", activeReciter = "alafasy") {
    if (!elReciterList) return;
    const en = isEn();
    const map = (window.APP_DATA && window.APP_DATA.reciters) || {};
    const q = normalizeArabicSearch(filterQuery);
    const entries = Object.entries(map).filter(([key, item]) => {
      if (!q) return true;
      const enName = (I18N.RECITER_NAMES_EN[key] || "").toLowerCase();
      return normalizeArabicSearch(item.name).includes(q) || enName.includes(q);
    });
    elReciterList.innerHTML = "";
    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-msg";
      empty.style.padding = "8px";
      empty.textContent = en ? "No matching reciter" : "لا يوجد قارئ مطابق";
      elReciterList.appendChild(empty);
      return;
    }
    entries.forEach(([key, item]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `qp-reciter-item${key === activeReciter ? " active" : ""}`;
      btn.textContent = (en && I18N.RECITER_NAMES_EN[key]) ? I18N.RECITER_NAMES_EN[key] : item.name;
      if (key === activeReciter) {
        const chk = document.createElement("span");
        chk.textContent = "✓";
        btn.appendChild(chk);
      }
      btn.addEventListener("click", () => {
        elReciterPopover.classList.add("hidden");
        elReciterBtn.setAttribute("aria-expanded", "false");
        sendQuranCmd({ type: "set-reciter", reciter: key });
      });
      elReciterList.appendChild(btn);
    });
  }

  function updateQuranPlayerUI(state) {
    const en = isEn(state);
    populateSurahOptions(en);
    const map = (window.APP_DATA && window.APP_DATA.reciters) || {};
    const rawReciter = liveStatus.reciter || (state && state.reciter) || "alafasy";
    const reciter = map[rawReciter] ? rawReciter : "alafasy";
    const surah = Number(liveStatus.surah || (state && state.surah) || 67);
    const vol = Number(liveStatus.quranVolume ?? (state && state.quranVolume) ?? 40);
    const loop = Boolean(liveStatus.quranLoop ?? (state && state.quranLoop));
    const autoNext = (liveStatus.quranAutoNext !== undefined)
      ? Boolean(liveStatus.quranAutoNext)
      : (state && state.quranAutoNext !== false);

    if (elReciterName) {
      elReciterName.textContent = (en && I18N.RECITER_NAMES_EN[reciter]) || (map[reciter] && map[reciter].name) || "مشاري راشد العفاسي";
    }
    if (elReciterPopover && !elReciterPopover.classList.contains("hidden")) {
      renderPopupReciters(elReciterSearch ? elReciterSearch.value : "", reciter);
    }
    if (elSurahSelect.querySelector(`option[value="${surah}"]`)) {
      elSurahSelect.value = String(surah);
    }

    elTogglePlay.textContent = liveStatus.quranPlaying ? (en ? "Pause" : "إيقاف") : (en ? "Play" : "تشغيل");
    elVolume.value = String(vol);
    elLoop.checked = loop;
    elAutoNext.checked = autoNext;

    const dur = Number(liveStatus.quranDuration || 0);
    const cur = Number(liveStatus.quranCurrentTime || 0);
    if (dur > 0 && !Number.isNaN(dur)) {
      elSeekRow.classList.remove("hidden");
      elCurrTime.textContent = formatMMSS(cur);
      elDuration.textContent = formatMMSS(dur);
      elSeek.value = String(Math.floor((cur / dur) * 100));
    } else {
      elSeekRow.classList.add("hidden");
    }
  }

  function updatePinnedUI(state) {
    const pt = state && state.pinnedTask;
    if (!pt || !pt.text) {
      elPinnedWrap.classList.add("hidden");
      return;
    }
    elPinnedText.textContent = `${tr(state, "هدفي الآن", "Current goal")}: ${pt.text}`;
    elPinnedWrap.classList.remove("hidden");
  }

  function updateAdhkarCTA(state, timings) {
    const en = isEn(state);
    const now = new Date();
    const h = now.getHours();
    let isEvening = h >= 15 || h < 4;
    if (timings && timings.Asr) {
      const asrDate = parseTime24ToTodayDate(timings.Asr);
      if (!Number.isNaN(asrDate.getTime())) {
        isEvening = now >= asrDate || h < 4;
      }
    }
    activeAdhkarKey = isEvening ? "evening" : "morning";
    elAdhkarLabel.textContent = isEvening
      ? (en ? "Evening Adhkar" : "أذكار المساء")
      : (en ? "Morning Adhkar" : "أذكار الصباح");

    const items = (window.APP_DATA && window.APP_DATA.adhkarCategories && window.APP_DATA.adhkarCategories[activeAdhkarKey]) || [];
    const counts = (state && state.adhkarCounts) || {};
    const remaining = items.filter((item) => (counts[item.id] || 0) < item.target).length;
    elAdhkarStatus.textContent = remaining === 0
      ? (en ? "Completed ✓" : "مكتملة ✓")
      : (en ? `${remaining} left` : `متبقي ${remaining}`);
  }

  function updateCountdown(timings) {
    const state = loadState();
    const en = isEn(state);
    const next = getNextPrayerInfo(timings, en);
    if (!next) {
      elNextName.textContent = en ? "Open app to load times" : "افتح التطبيق لتحديث المواقيت";
      elCountdown.textContent = "--:--:--";
      suggestedSessionMins = null;
    } else {
      elNextName.textContent = next.name;
      const diffSec = Math.max(0, Math.floor((next.target - new Date()) / 1000));
      const hrs = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      const secs = diffSec % 60;
      elCountdown.textContent = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      const minsLeft = Math.floor(diffSec / 60);
      suggestedSessionMins = (minsLeft >= 10 && minsLeft <= 90) ? Math.max(5, minsLeft - 5) : null;
    }

    if (liveStatus.timerRunning) {
      elSessionBtn.classList.add("is-running");
      const modeLabel = liveStatus.timerMode === "break"
        ? (en ? "Break Time" : "فترة الراحة")
        : (liveStatus.timerMode === "flow" ? (en ? "Open Flowtime" : "استرسال مفتوح") : (en ? "Focus Session" : "جلسة المذاكرة"));
      elSessionBtn.textContent = `${modeLabel} • ${formatMMSS(liveStatus.displaySeconds)}`;
    } else {
      elSessionBtn.classList.remove("is-running");
      elSessionBtn.textContent = (suggestedSessionMins && next)
        ? (en ? `Session before ${next.name} (${suggestedSessionMins}m)` : `ابدأ جلسة قبل ${next.name} (${suggestedSessionMins} د)`)
        : (en ? "Start Focus Session" : "ابدأ جلسة تركيز الآن");
    }
    return next;
  }

  function applyPopupLocale(state) {
    const en = isEn(state);
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
    if (elOpenMain) elOpenMain.textContent = en ? "Open App ↗" : "فتح التطبيق ↗";
    if (elTabPrayers) elTabPrayers.textContent = en ? "Prayers & Quran" : "الصلوات والقرآن";
    if (elTabTasbeeh) elTabTasbeeh.textContent = en ? "Tasbeeh" : "السبحة الإلكترونية";
    if (elHeaderTitle) {
      elHeaderTitle.textContent = activePopupTab === "tasbeeh"
        ? (en ? "Sakina — Tasbeeh" : "سكينة — السبحة الإلكترونية")
        : (en ? "Sakina — Today's Prayers" : "سكينة — مواقيت اليوم");
    }
    const setTxt = (id, ar, enTxt) => { const n = document.getElementById(id); if (n) n.textContent = en ? enTxt : ar; };
    setTxt("lbl-next-prayer", "الصلاة القادمة", "Next Prayer");
    setTxt("lbl-time-left", "المتبقي", "Remaining");
    setTxt("popup-kahf-pill", "اقرأها الآن", "Read Now");
    setTxt("lbl-qp-next", "التالية", "Auto-next");
    setTxt("lbl-qp-loop", "تكرار", "Loop");
    setTxt("lbl-tasbeeh-target", "الهدف في الدورة:", "Cycle Goal:");
    setTxt("btn-tasbeeh-open", "مفتوح", "Open");
    setTxt("lbl-tasbeeh-today", "اليوم:", "Today:");
    setTxt("lbl-tasbeeh-unit", "تسبيحة", "counts");
    setTxt("btn-tasbeeh-reset", "تصفير", "Reset");
    if (elBack15) elBack15.textContent = en ? "-15s" : "-15ث";
    if (elFwd15) elFwd15.textContent = en ? "+15s" : "+15ث";
    if (elReciterSearch) elReciterSearch.placeholder = en ? "Search reciter..." : "ابحث عن القارئ...";
  }

  function render() {
    const state = loadState();
    const en = isEn(state);
    document.documentElement.setAttribute("data-theme", state.theme === "light" ? "light" : "dark");
    applyPopupLocale(state);
    const timings = getTimings(state);
    const next = updateCountdown(timings);
    updatePinnedUI(state);
    updateAdhkarCTA(state, timings);
    updateQuranPlayerUI(state);

    const kahf = getKahfWindowState(timings, en);
    const kahfDone = kahf.active && state.kahfDoneFriday === kahf.fridayKey;
    elKahfBtn.classList.toggle("hidden", !kahf.active || kahfDone);
    if (kahf.active && !kahfDone) {
      elKahfLabel.textContent = kahf.label;
    }

    elList.innerHTML = "";
    if (!timings) {
      const empty = document.createElement("div");
      empty.className = "empty-msg";
      empty.style.gridColumn = "1 / -1";
      empty.textContent = en ? "No saved timings yet — open the app once to load." : "لا توجد مواقيت محفوظة بعد — افتح التطبيق مرة واحدة للتحميل.";
      elList.appendChild(empty);
      syncWindowHeight();
      return;
    }

    const prayersDone = state.prayersDone || {};
    PRAYER_LABELS.forEach((p) => {
      const isDone = Boolean(prayersDone[p.key]);
      const isNext = next && next.key === p.key && p.obligatory;

      const row = document.createElement("div");
      row.className = `prayer-row${isDone ? " is-done" : ""}${isNext ? " is-next" : ""}`;

      const left = document.createElement("div");
      left.className = "prayer-left";

      if (p.obligatory) {
        const chk = document.createElement("button");
        chk.type = "button";
        chk.className = "prayer-check";
        chk.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        chk.addEventListener("click", () => {
          const fresh = loadState();
          if (!fresh.prayersDone) fresh.prayersDone = {};
          const markedDone = !fresh.prayersDone[p.key];
          fresh.prayersDone[p.key] = markedDone;
          const delta = markedDone ? 1 : -1;
          const today = getTodayKey();
          const mKey = today.slice(0, 7);
          const yKey = today.slice(0, 4);
          if (!fresh.weeklyLog || typeof fresh.weeklyLog !== "object") fresh.weeklyLog = {};
          if (!fresh.weeklyLog[today]) fresh.weeklyLog[today] = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
          fresh.weeklyLog[today].prayers = Math.max(0, (fresh.weeklyLog[today].prayers || 0) + delta);
          if (!fresh.monthlyLog || typeof fresh.monthlyLog !== "object") fresh.monthlyLog = {};
          if (!fresh.monthlyLog[mKey]) fresh.monthlyLog[mKey] = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
          fresh.monthlyLog[mKey].prayers = Math.max(0, (fresh.monthlyLog[mKey].prayers || 0) + delta);
          if (!fresh.yearlyLog || typeof fresh.yearlyLog !== "object") fresh.yearlyLog = {};
          if (!fresh.yearlyLog[yKey]) fresh.yearlyLog[yKey] = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
          fresh.yearlyLog[yKey].prayers = Math.max(0, (fresh.yearlyLog[yKey].prayers || 0) + delta);
          const hijri = getHijriPeriodKeys(fresh);
          if (hijri.month === 9 && hijri.year) {
            const hKey = String(hijri.year);
            if (!fresh.ramadanLog || typeof fresh.ramadanLog !== "object") fresh.ramadanLog = {};
            if (!fresh.ramadanLog[hKey]) fresh.ramadanLog[hKey] = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
            fresh.ramadanLog[hKey].prayers = Math.max(0, (fresh.ramadanLog[hKey].prayers || 0) + delta);
          }
          saveState(fresh);
          if (window.sakinaPopup && typeof window.sakinaPopup.notifyStateChanged === "function") {
            window.sakinaPopup.notifyStateChanged();
          }
          render();
        });
        left.appendChild(chk);
      }

      const name = document.createElement("span");
      name.className = "prayer-name";
      name.textContent = (en && I18N.PRAYER_NAMES_EN[p.key]) || p.name;
      left.appendChild(name);

      if (isNext) {
        const badge = document.createElement("span");
        badge.className = "badge-next";
        badge.textContent = en ? "Next" : "القادمة";
        left.appendChild(badge);
      }

      const time = document.createElement("span");
      time.className = "prayer-time";
      time.textContent = timings[p.key] ? formatTime12Arabic(timings[p.key], en) : "—";

      row.append(left, time);
      elList.appendChild(row);
    });
    renderTasbeehUI(state);
    syncWindowHeight();
  }

  let lastSentHeight = 0;
  function syncWindowHeight(forceMeasure = false) {
    if (!window.sakinaPopup || typeof window.sakinaPopup.resizeHeight !== "function") return;
    if (lastSentHeight > 0 && !forceMeasure) return;
    requestAnimationFrame(() => {
      const shell = document.querySelector(".popup-shell");
      if (!shell || !elPanesWrap || !elPanePrayers || !elPaneTasbeeh) return;

      // Measure both panes once so the popup keeps ONE consistent height without flickering
      const prevPrayersHidden = elPanePrayers.classList.contains("hidden");
      const prevTasbeehHidden = elPaneTasbeeh.classList.contains("hidden");
      elPanePrayers.classList.remove("hidden");
      elPaneTasbeeh.classList.add("hidden");
      elPanePrayers.style.minHeight = "";
      elPaneTasbeeh.style.minHeight = "";
      const hPrayers = elPanePrayers.getBoundingClientRect().height;

      elPanePrayers.classList.add("hidden");
      elPaneTasbeeh.classList.remove("hidden");
      const hTasbeeh = elPaneTasbeeh.getBoundingClientRect().height;

      elPanePrayers.classList.toggle("hidden", prevPrayersHidden);
      elPaneTasbeeh.classList.toggle("hidden", prevTasbeehHidden);

      const paneHeight = Math.ceil(Math.max(hPrayers, hTasbeeh));
      elPanePrayers.style.minHeight = `${paneHeight}px`;
      elPaneTasbeeh.style.minHeight = `${paneHeight}px`;

      const totalH = Math.ceil(shell.getBoundingClientRect().height);
      if (totalH > fixedPopupHeight) fixedPopupHeight = totalH;
      if (fixedPopupHeight > 100 && fixedPopupHeight !== lastSentHeight) {
        lastSentHeight = fixedPopupHeight;
        window.sakinaPopup.resizeHeight(fixedPopupHeight);
      }
    });
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getHijriPeriodKeys(state) {
    let month = state && state.prayerCache && Number(state.prayerCache.hijriMonth);
    let year = state && state.prayerCache && Number(state.prayerCache.hijriYear);
    if (!month || !year) {
      try {
        const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", year: "numeric" }).formatToParts(new Date());
        month = Number((parts.find((p) => p.type === "month") || {}).value || 0);
        year = Number((parts.find((p) => p.type === "year") || {}).value || 0);
      } catch {
        month = 0;
        year = 0;
      }
    }
    return { month, year };
  }

  function renderTasbeehUI(state) {
    const en = isEn(state);
    const t = Object.assign({ phraseKey: "subhan", count: 0, target: 33 }, (state && state.popupTasbeeh) || {});
    const phraseObj = TASBEEH_PHRASES.find((p) => p.key === t.phraseKey) || TASBEEH_PHRASES[0];

    if (elTasbeehPhrases) {
      elTasbeehPhrases.innerHTML = "";
      TASBEEH_PHRASES.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tasbeeh-phrase-chip${p.key === phraseObj.key ? " active" : ""}`;
        btn.textContent = en ? p.en : p.label;
        btn.addEventListener("click", () => {
          const fresh = loadState();
          fresh.popupTasbeeh = Object.assign({ phraseKey: "subhan", count: 0, target: 33 }, fresh.popupTasbeeh || {}, { phraseKey: p.key });
          saveState(fresh);
          renderTasbeehUI(fresh);
        });
        elTasbeehPhrases.appendChild(btn);
      });
    }

    if (elTasbeehTargets) {
      elTasbeehTargets.querySelectorAll(".tasbeeh-target-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.target) === Number(t.target));
      });
    }

    if (elTasbeehPhraseTitle) elTasbeehPhraseTitle.textContent = en ? phraseObj.en : phraseObj.label;
    if (elTasbeehCount) elTasbeehCount.textContent = String(t.count || 0);
    if (elTasbeehGoal) {
      elTasbeehGoal.textContent = Number(t.target) > 0
        ? (en ? `of ${t.target}` : `من ${t.target}`)
        : (en ? "Open count" : "تسبيح مفتوح");
    }
    if (elTasbeehFill) {
      const targetNum = Number(t.target) > 0 ? Number(t.target) : 33;
      const pct = Number(t.target) > 0
        ? Math.min(100, Math.round(((t.count || 0) / targetNum) * 100))
        : Math.min(100, Math.round((((t.count || 0) % 33) / 33) * 100));
      elTasbeehFill.style.width = `${pct}%`;
    }

    const today = getTodayKey();
    const todayTasbeeh = (state && state.weeklyLog && state.weeklyLog[today] && state.weeklyLog[today].tasbeeh) || 0;
    if (elTasbeehTodayTotal) elTasbeehTodayTotal.textContent = String(todayTasbeeh);
  }

  function switchPopupTab(tab) {
    activePopupTab = tab === "tasbeeh" ? "tasbeeh" : "prayers";
    if (elTabPrayers) elTabPrayers.classList.toggle("active", activePopupTab === "prayers");
    if (elTabTasbeeh) elTabTasbeeh.classList.toggle("active", activePopupTab === "tasbeeh");
    if (elPanePrayers) elPanePrayers.classList.toggle("hidden", activePopupTab !== "prayers");
    if (elPaneTasbeeh) elPaneTasbeeh.classList.toggle("hidden", activePopupTab !== "tasbeeh");
    if (elHeaderTitle) {
      const en = isEn();
      elHeaderTitle.textContent = activePopupTab === "tasbeeh"
        ? (en ? "Sakina — Tasbeeh" : "سكينة — السبحة الإلكترونية")
        : (en ? "Sakina — Today's Prayers" : "سكينة — مواقيت اليوم");
    }
    if (activePopupTab === "tasbeeh") {
      renderTasbeehUI(loadState());
    }
  }

  function incrementPopupTasbeeh() {
    const fresh = loadState();
    const t = Object.assign({ phraseKey: "subhan", count: 0, target: 33 }, fresh.popupTasbeeh || {});
    t.count = (Number(t.count) || 0) + 1;
    fresh.popupTasbeeh = t;

    const today = getTodayKey();
    const monthKey = today.slice(0, 7);
    const yearKey = today.slice(0, 4);
    if (!fresh.weeklyLog || typeof fresh.weeklyLog !== "object") fresh.weeklyLog = {};
    if (!fresh.weeklyLog[today]) fresh.weeklyLog[today] = { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
    fresh.weeklyLog[today].tasbeeh = (fresh.weeklyLog[today].tasbeeh || 0) + 1;

    if (!fresh.monthlyLog || typeof fresh.monthlyLog !== "object") fresh.monthlyLog = {};
    if (!fresh.monthlyLog[monthKey]) fresh.monthlyLog[monthKey] = { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
    fresh.monthlyLog[monthKey].tasbeeh = (fresh.monthlyLog[monthKey].tasbeeh || 0) + 1;

    if (!fresh.yearlyLog || typeof fresh.yearlyLog !== "object") fresh.yearlyLog = {};
    if (!fresh.yearlyLog[yearKey]) fresh.yearlyLog[yearKey] = { focusMins: 0, prayers: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
    fresh.yearlyLog[yearKey].tasbeeh = (fresh.yearlyLog[yearKey].tasbeeh || 0) + 1;

    const hijri = getHijriPeriodKeys(fresh);
    if (hijri.month === 9 && hijri.year) {
      const hKey = String(hijri.year);
      if (!fresh.ramadanLog || typeof fresh.ramadanLog !== "object") fresh.ramadanLog = {};
      if (!fresh.ramadanLog[hKey]) fresh.ramadanLog[hKey] = { focusMins: 0, prayers: 0, taraweeh: 0, adhkar: 0, todosDone: 0, wird: 0, tasbeeh: 0 };
      fresh.ramadanLog[hKey].tasbeeh = (fresh.ramadanLog[hKey].tasbeeh || 0) + 1;
    }

    saveState(fresh);
    renderTasbeehUI(fresh);
    if (window.sakinaPopup && typeof window.sakinaPopup.notifyStateChanged === "function") {
      window.sakinaPopup.notifyStateChanged();
    }
  }

  if (elTabPrayers && elTabTasbeeh) {
    elTabPrayers.addEventListener("click", () => switchPopupTab("prayers"));
    elTabTasbeeh.addEventListener("click", () => switchPopupTab("tasbeeh"));
  }

  // Horizontal swipe / wheel left-right & arrow keys to flip between Prayers & Tasbeeh
  let touchStartX = null;
  document.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 45) {
      switchPopupTab(dx > 0 ? "tasbeeh" : "prayers");
    }
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
    if (e.key === "ArrowLeft") {
      switchPopupTab("tasbeeh");
    } else if (e.key === "ArrowRight") {
      switchPopupTab("prayers");
    } else if (e.code === "Space" && activePopupTab === "tasbeeh") {
      e.preventDefault();
      incrementPopupTasbeeh();
    }
  });

  if (elTasbeehTargets) {
    elTasbeehTargets.querySelectorAll(".tasbeeh-target-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fresh = loadState();
        fresh.popupTasbeeh = Object.assign({ phraseKey: "subhan", count: 0, target: 33 }, fresh.popupTasbeeh || {}, { target: Number(btn.dataset.target) });
        saveState(fresh);
        renderTasbeehUI(fresh);
      });
    });
  }

  if (elTasbeehTap) {
    elTasbeehTap.addEventListener("click", () => {
      elTasbeehTap.classList.add("is-tapped");
      setTimeout(() => elTasbeehTap.classList.remove("is-tapped"), 90);
      incrementPopupTasbeeh();
    });
  }

  if (elTasbeehReset) {
    elTasbeehReset.addEventListener("click", () => {
      const fresh = loadState();
      fresh.popupTasbeeh = Object.assign({ phraseKey: "subhan", count: 0, target: 33 }, fresh.popupTasbeeh || {}, { count: 0 });
      saveState(fresh);
      renderTasbeehUI(fresh);
    });
  }

  // Quran Player Events
  if (elReciterBtn && elReciterPopover) {
    elReciterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = elReciterPopover.classList.contains("hidden");
      if (willOpen) {
        const state = loadState();
        const curReciter = liveStatus.reciter || state.reciter || "alafasy";
        if (elReciterSearch) elReciterSearch.value = "";
        renderPopupReciters("", curReciter);
        elReciterPopover.classList.remove("hidden");
        elReciterBtn.setAttribute("aria-expanded", "true");
        if (elReciterSearch) setTimeout(() => elReciterSearch.focus(), 10);
      } else {
        elReciterPopover.classList.add("hidden");
        elReciterBtn.setAttribute("aria-expanded", "false");
      }
    });
    elReciterPopover.addEventListener("click", (e) => e.stopPropagation());
    if (elReciterSearch) {
      elReciterSearch.addEventListener("input", () => {
        const state = loadState();
        const curReciter = liveStatus.reciter || state.reciter || "alafasy";
        renderPopupReciters(elReciterSearch.value, curReciter);
      });
      elReciterSearch.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          elReciterPopover.classList.add("hidden");
          elReciterBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
    document.addEventListener("click", (e) => {
      if (elReciterPicker && !elReciterPicker.contains(e.target)) {
        elReciterPopover.classList.add("hidden");
        elReciterBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  elSurahSelect.addEventListener("change", () => {
    sendQuranCmd({ type: "select-surah", surah: Number(elSurahSelect.value) });
  });

  elTogglePlay.addEventListener("click", () => sendQuranCmd({ type: "toggle-play" }));
  elPrevSurah.addEventListener("click", () => sendQuranCmd({ type: "prev-surah" }));
  elNextSurah.addEventListener("click", () => sendQuranCmd({ type: "next-surah" }));
  elBack15.addEventListener("click", () => sendQuranCmd({ type: "seek-delta", delta: -15 }));
  elFwd15.addEventListener("click", () => sendQuranCmd({ type: "seek-delta", delta: 15 }));
  elSeek.addEventListener("input", () => sendQuranCmd({ type: "seek-pct", pct: Number(elSeek.value) }));
  elVolume.addEventListener("input", () => sendQuranCmd({ type: "set-volume", volume: Number(elVolume.value) }));
  elAutoNext.addEventListener("change", () => sendQuranCmd({ type: "set-auto-next", autoNext: elAutoNext.checked }));
  elLoop.addEventListener("change", () => sendQuranCmd({ type: "set-loop", loop: elLoop.checked }));

  elPinnedDone.addEventListener("click", () => {
    const fresh = loadState();
    const pt = fresh.pinnedTask;
    if (!pt || !Array.isArray(fresh.todos)) return;
    const todo = fresh.todos.find((t) => t.id === pt.id);
    if (todo) {
      if (pt.subId && Array.isArray(todo.subtasks)) {
        todo.subtasks = todo.subtasks.filter((s) => s.id !== pt.subId);
        if (todo.subtasks.length === 0) {
          fresh.todos = fresh.todos.filter((t) => t.id !== pt.id);
        }
      } else {
        fresh.todos = fresh.todos.filter((t) => t.id !== pt.id);
      }
    }
    fresh.pinnedTask = null;
    saveState(fresh);
    if (window.sakinaPopup && typeof window.sakinaPopup.notifyStateChanged === "function") {
      window.sakinaPopup.notifyStateChanged();
    }
    render();
  });

  elOpenMain.addEventListener("click", () => {
    if (window.sakinaPopup) window.sakinaPopup.runAction("open-app");
  });

  elSessionBtn.addEventListener("click", () => {
    if (!window.sakinaPopup) return;
    if (liveStatus.timerRunning) {
      window.sakinaPopup.runAction("open-study");
    } else {
      window.sakinaPopup.runAction("start-prayer-session", { mins: suggestedSessionMins });
    }
  });

  elKahfBtn.addEventListener("click", () => {
    if (window.sakinaPopup) window.sakinaPopup.runAction("open-kahf");
  });

  elAdhkarBtn.addEventListener("click", () => {
    if (window.sakinaPopup) {
      window.sakinaPopup.runAction("open-adhkar", { cat: activeAdhkarKey });
    }
  });

  if (window.sakinaPopup) {
    if (typeof window.sakinaPopup.onRefresh === "function") {
      window.sakinaPopup.onRefresh((status) => {
        if (status) liveStatus = { ...liveStatus, ...status };
        render();
      });
    }
    if (typeof window.sakinaPopup.onLiveStatus === "function") {
      window.sakinaPopup.onLiveStatus((status) => {
        if (status) {
          liveStatus = { ...liveStatus, ...status };
          const state = loadState();
          const timings = getTimings(state);
          updateCountdown(timings);
          updateQuranPlayerUI(state);
        }
      });
    }
  }

  render();
  setInterval(() => {
    const state = loadState();
    const timings = getTimings(state);
    updateCountdown(timings);
    updateAdhkarCTA(state, timings);
  }, 1000);
})();
