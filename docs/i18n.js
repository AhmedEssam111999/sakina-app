(function () {
  "use strict";

  const ID_TEXT_EN = {
    "splash-title": "Sakina",
    "splash-tagline": "Calm Focus & Blessed Time",
    "brand-title": "Sakina",
    "brand-sub": "Calm Focus & Blessed Time",
    "btn-exit-focus": "Show Menu & Tasks",
    "friday-salawat-title": "Send blessings upon Prophet Muhammad ﷺ • \"Allahumma salli wa sallim 'ala Nabiyyina Muhammad\"",
    "mode-focus": "Focus",
    "mode-flow": "Flowtime",
    "mode-break": "Break",
    "label-toggle-settings": "Time & Mode",
    "label-blocker-btn": "App Blocker",
    "label-timer-fs": "Fullscreen Timer",
    "presets-label": "Quick presets:",
    "lbl-focus-mins": "Focus (min)",
    "lbl-break-mins": "Short Break (min)",
    "lbl-long-break-mins": "Long Break (every 4)",
    "lbl-toggle-alarm": "Gentle chime when session or break ends",
    "btn-test-alarm": "Test Sound",
    "lbl-toggle-auto-next": "Auto-start break / next session",
    "lbl-flow-min": "Flow min (m):",
    "lbl-toggle-autostart": "Launch quietly at startup (for Adhan alerts)",
    "lbl-backup": "Backup:",
    "btn-export-data": "Export Data",
    "btn-import-data": "Import",
    "sadaqah-settings-note": "Sakina is 100% free for the sake of Allah, with zero ads or tracking.",
    "lbl-android-lock-mode": "Focus Lock Mode (Phone / Tablet)",
    "btn-android-overlay-perm": "Enable Lock Permission",
    "btn-android-usage-perm": "Enable App Monitor",
    "lbl-android-selective": "Select distracting apps to block (PDFs & study apps stay open):",
    "btn-android-scan-apps": "Choose from installed apps",
    "lbl-toggle-blocker": "Block selected apps during focus sessions",
    "btn-scan-apps": "Scan Open Apps",
    "btn-pick-exe": "Pick App File",
    "lbl-blocked-apps": "Blocked apps during session:",
    "lbl-blocked-sites": "Blocked distracting sites (keeps browser open for lectures):",
    "quran-badge": "Optional",
    "quran-card-title": "Calm Recitation While Studying",
    "lbl-auto-next-surah": "Next",
    "lbl-loop-surah": "Loop",
    "todo-card-title": "Study Tasks",
    "btn-toggle-note": "Where I stopped?",
    "btn-clear-done": "Clear Done",
    "lbl-tomorrow-priority": "Tomorrow's Priority",
    "niyyah-label": "Gentle Reminder:",
    "mob-sub-prayers": "Prayer Times",
    "mob-sub-adhkar": "Adhkar List",
    "prayers-card-title": "Today's Prayer Times",
    "next-prayer-lbl": "Next Prayer",
    "next-rem-lbl": "Remaining",
    "lbl-sunnah-row": "Optional Sunnah:",
    "lbl-duha": "Duha",
    "lbl-shaf": "Shaf'",
    "lbl-witr": "Witr",
    "lbl-taraweeh": "Taraweeh",
    "lbl-toggle-prayer-alert": "Adhan alert when prayer time enters",
    "lbl-toggle-pre-prayer": "10-min reminder before Adhan to prepare & make Wudu",
    "weekly-label": "Weekly Barakah:",
    "adhkar-card-title": "Daily Adhkar",
    "btn-reset-adhkar": "Reset Section",
    "kahf-title": "Surah Al-Kahf Reminder",
    "kahf-desc": "\"Whoever reads Surah Al-Kahf on Friday will have a light between the two Fridays\" — Thursday Maghrib to Friday Maghrib.",
    "btn-open-kahf": "Read Al-Kahf",
    "lbl-kahf-done": "Completed",
    "btn-bookmark-page": "Save Mark",
    "lbl-wird-done": "Daily Wird",
    "stats-page-title": "Progress & Barakah Stats",
    "stats-chart-legend": "Combined score from study, prayers & Quran",
    "welcome-title": "Welcome to Sakina",
    "welcome-sub": "Calm Focus & Blessed Time — 100% Free Sadaqah Jariyah",
    "lbl-welcome-lang": "Language:",
    "lbl-welcome-city": "Your Prayer City:",
    "btn-welcome-start": "Bismillah — Get Started",
    "welcome-sadaqah-note": "Completely free with zero ads • Keep us in your sincere prayers",
    "qibla-title": "Qibla Compass",
    "qibla-hint-text": "For best accuracy, wave phone in a figure-8 away from metal",
    "btn-study-view-focus": "⏱ Focus & Tasks",
    "btn-study-view-notes": "📓 Study Notebook",
    "lbl-study-view-focus": "Focus & Tasks",
    "lbl-study-view-notes": "Study Notebook",
    "mob-sub-notes": "Notes"
  };

  const ID_PLACEHOLDER_EN = {
    "input-custom-exe": "Or type process name e.g. steam.exe",
    "input-custom-site": "Add site e.g. youtube.com",
    "reciter-search-input": "Search reciter...",
    "study-note-input": "Jot down the page number or last thought...",
    "todo-input": "Add a study task to focus on...",
    "tomorrow-priority-input": "Top task for tomorrow (auto-added at midnight)...",
    "input-custom-city": "Type any city & country (e.g. London, UK)"
  };

  const ID_TITLE_EN = {
    "btn-always-top": "Keep window always on top",
    "btn-deep-focus": "Toggle fullscreen (F11 / Esc)",
    "btn-theme": "Switch theme (Dark / Light)",
    "btn-lang": "التبديل للعربية",
    "btn-detect-location": "Auto-detect my location",
    "btn-open-qibla": "Qibla Compass",
    "btn-custom-city-toggle": "Search any city worldwide",
    "btn-refresh-prayers": "Refresh prayer times"
  };

  const SELECTOR_TEXT_EN = [
    ["#tab-study span", "Focus Session"],
    ["#tab-worship span", "Prayer & Adhkar"],
    ["#tab-quran span:first-of-type", "Quran"],
    ["#tab-stats span", "Stats"],
    ["#mob-tab-study span", "Focus"],
    ["#mob-tab-worship span", "Prayers"],
    ["#mob-tab-quran span:first-of-type", "Quran"],
    ["#mob-tab-stats span", "Stats"],
    ["#mob-sub-timer", "Timer & Audio"],
    ["#mob-sub-todos span:first-child", "Tasks"],
    [".adhkar-tab[data-cat='morning']", "Morning"],
    [".adhkar-tab[data-cat='evening']", "Evening"],
    [".adhkar-tab[data-cat='studyExams']", "Study & Exams"],
    [".adhkar-tab[data-cat='afterPrayer']", "After Prayer"],
    [".adhkar-tab[data-cat='sleep']", "Sleep"],
    [".adhkar-tab[data-cat='repentance']", "Repentance"],
    [".adhkar-tab[data-cat='work']", "Work & Tawakkul"],
    [".adhkar-tab[data-cat='tasbeeh']", "Tasbeeh"],
    [".stats-period-btn[data-period='week']", "Week"],
    [".stats-period-btn[data-period='month']", "Month"],
    [".stats-period-btn[data-period='year']", "Year"],
    [".stats-period-btn[data-period='ramadan']", "🌙 Ramadan"],
    ["#select-android-lock-mode option[value='strict']", "Full Device Lock during session (Phones)"],
    ["#select-android-lock-mode option[value='selective']", "Block Distracting Apps Only (Tablets & Work)"],
    ["#select-android-lock-mode option[value='none']", "Calm Timer Only (No Lock)"],
    [".welcome-tips", "<li><strong>1. Set Your Location:</strong> Choose auto-detect or any city worldwide for accurate Adhan & prayer times.</li><li><strong>2. Protect Your Focus:</strong> Block distracting apps/sites during focus sessions while keeping study tools open.</li><li><strong>3. Offline Quran & Stats:</strong> Full 604-page Mushaf offline plus weekly, monthly, yearly & Ramadan tracking.</li>"]
  ];

  const CITY_LABELS_EN = {
    "auto": "📍 Auto-detect Location",
    "custom": "🔍 Other City (Type name)...",
    "Cairo,Egypt": "Cairo, Egypt",
    "Giza,Egypt": "Giza, Egypt",
    "Alexandria,Egypt": "Alexandria, Egypt",
    "Mansoura,Egypt": "Mansoura, Egypt",
    "Tanta,Egypt": "Tanta, Egypt",
    "Zagazig,Egypt": "Zagazig, Egypt",
    "Ismailia,Egypt": "Ismailia, Egypt",
    "Asyut,Egypt": "Asyut, Egypt",
    "Luxor,Egypt": "Luxor, Egypt",
    "Aswan,Egypt": "Aswan, Egypt",
    "Makkah,Saudi Arabia": "Makkah, Saudi Arabia",
    "Madinah,Saudi Arabia": "Madinah, Saudi Arabia",
    "Riyadh,Saudi Arabia": "Riyadh, Saudi Arabia",
    "Dubai,United Arab Emirates": "Dubai, UAE",
    "Amman,Jordan": "Amman, Jordan",
    "Istanbul,Turkey": "Istanbul, Turkey",
    "London,United Kingdom": "London, UK",
    "Paris,France": "Paris, France",
    "Berlin,Germany": "Berlin, Germany",
    "Toronto,Canada": "Toronto, Canada",
    "New York,United States": "New York, USA",
    "Kuala Lumpur,Malaysia": "Kuala Lumpur, Malaysia",
    "Jakarta,Indonesia": "Jakarta, Indonesia"
  };

  const PRAYER_NAMES_EN = {
    Fajr: "Fajr",
    Sunrise: "Sunrise",
    Dhuhr: "Dhuhr",
    Asr: "Asr",
    Maghrib: "Maghrib",
    Isha: "Isha"
  };

  const RECITER_NAMES_EN = {
    alafasy: "Mishary Rashid Alafasy",
    minshawi: "Muhammad Siddiq Al-Minshawi",
    husary: "Mahmoud Khalil Al-Husary",
    abdulbasit: "Abdulbasit Abdulsamad",
    maher: "Maher Al-Muaiqly",
    dosari: "Yasser Al-Dosari",
    qatami: "Nasser Al-Qatami",
    ajmi: "Ahmad Al-Ajmi",
    ghamdi: "Saad Al-Ghamdi",
    abkar: "Idrees Abkar",
    abbad: "Fares Abbad",
    luhaidan: "Muhammad Al-Luhaidan",
    sudais: "Abdulrahman Al-Sudais",
    shuraim: "Saud Al-Shuraim",
    jalil: "Khalid Al-Jalil",
    hudhaifi: "Ali Al-Hudhaifi",
    ayyub: "Muhammad Ayyub",
    shatri: "Abu Bakr Al-Shatri",
    baleela: "Bandar Baleela",
    yamani: "Wadee Al-Yamani",
    jibreel: "Muhammad Jibreel",
    tablawi: "Muhammad Al-Tablawi",
    ismail: "Mustafa Ismail",
    banna: "Mahmoud Ali Al-Banna"
  };

  const ADHKAR_NOTES_EN = {
    m1: "Protection from Shaytan until evening",
    m2: "Sufficient against all harm (Ikhlas, Falaq, Nas)",
    m3: "Opening morning remembrance",
    m4: "Asking Allah for beneficial knowledge & accepted deeds",
    m5: "Master supplication for forgiveness",
    m6: "Protection from sudden harm",
    m7: "Contentment with Allah, Islam & Muhammad ﷺ",
    m8: "Sufficiency in Allah against worries",
    m9: "Seeking Allah's help in all affairs",
    m10: "Multiplied reward of praise",
    m11: "Shield from Shaytan & great reward",
    m12: "Sins forgiven even if like sea foam",
    m13: "Forgiveness & ease in affairs",
    e1: "Protection until morning",
    e2: "Sufficient against all harm",
    e3: "Opening evening remembrance",
    e4: "Master supplication for forgiveness",
    e5: "Protection from sudden harm",
    e6: "Seeking refuge from harm of creation",
    e7: "Sufficiency against worries",
    e8: "Blessings upon Prophet Muhammad ﷺ",
    e9: "Shield from Shaytan",
    e10: "Great forgiveness of sins",
    e11: "Seeking repentance & relief",
    p1: "Opening after Salam",
    p2: "33x SubhanAllah",
    p3: "33x Alhamdulillah",
    p4: "33x Allahu Akbar",
    p5: "Completing 100",
    p6: "Recited after every obligatory prayer",
    p7: "Help in remembering & thanking Allah",
    s1: "Guardian from Allah until morning",
    s2: "Sunnah before sleep",
    s3: "Supplication upon lying down",
    s4: "33 SubhanAllah, 33 Alhamdulillah, 34 Allahu Akbar",
    s5: "Protection from punishment",
    t1: "Multiplied forgiveness",
    t2: "Light on the tongue, heavy on the Scale",
    t3: "Shield & immense reward",
    t4: "Relief of worry & clarity",
    t5: "Treasure from the treasures of Paradise",
    t6: "Allah sends 10 blessings for each one",
    se1: "Expansion of chest & clarity before study/exams",
    se2: "Making hard problems easy",
    se3: "Asking for beneficial knowledge",
    se4: "Syncing intention & seeking Barakah",
    se5: "Focus & sharp memory while studying",
    se6: "Entrusting what you studied to Allah",
    se7: "Upon entering exam hall or starting test",
    se8: "When distracted or stuck on a question",
    se9: "Reliance upon Allah for success",
    se10: "Calming anxiety before results/exams",
    se11: "Serenity & trust in Allah",
    rep1: "Master Istighfar — immense reward with certainty",
    rep2: "Deep forgiveness & sincere return",
    rep3: "Dua of Prophet Adam (AS) for mercy",
    rep4: "Dua of Yunus (AS) — answered supplication",
    rep5: "Dua of Prophet Musa (AS) for forgiveness",
    rep6: "Comprehensive prophetic dua for forgiveness",
    rep7: "Prophetic dua taught to Abu Bakr (RA)",
    rep8: "Prophetic Sunnah of frequent repentance",
    w1: "Seeking refuge from laziness, helplessness & worry",
    w2: "Morning Sunnah dua for blessed work & provision",
    w3: "Complete reliance (Tawakkul) upon Allah — suffices you",
    w4: "Entrusting all affairs to Allah & seeking His help",
    w5: "Seeking halal provision & sufficiency from Allah alone",
    w6: "Blessing in time, effort, sincerity & excellence at work",
    w7: "Strength & reliance solely through Allah"
  };

  const STUDY_REMINDERS_EN = [
    "\"Whoever treads a path seeking knowledge, Allah makes easy for them a path to Paradise.\"",
    "Renew your intention: disciplined study done well is an act of worship.",
    "Consistent small steps beat rare bursts — focus on one task right now.",
    "O Allah, nothing is easy except what You make easy."
  ];

  const EXACT_PHRASE_EN = {
    "أهلاً بك!": "Welcome!",
    "انتهت الجلسة": "Focus Session Complete",
    "بارك الله في وقتك، خذ راحة قصيرة.": "May Allah bless your effort — take a short break.",
    "تقبّل الله! انتهت الراحة": "Break Over",
    "حان وقت المذاكرة — جدّد نيتك واستعن بالله.": "Time to focus — renew your intention and begin.",
    "تبدأ الآن الراحة الطويلة!": "Long Break Started!",
    "أتممت 4 جلسات — استرح جيداً ولا تنسَ ذكر الله.": "4 sessions completed — rest well and remember Allah.",
    "بدأت جلسة جديدة": "New Focus Session Started",
    "جدّد نيتك وتوكل على الله.": "Renew your intention and trust in Allah.",
    "انتهى وقت الراحة": "Break Finished",
    "بدأت جلسة جديدة وتم تفعيل الحظر.": "New session started and blocker re-enabled.",
    "الجلسة مقفولة": "Session Locked",
    "متبقي دقائق للوصول للحد الأدنى للاسترسال.": "Minimum Flowtime threshold not reached yet.",
    "الجلسة مقفولة للتركيز": "Session Locked for Focus",
    "لا يمكن إغلاق التطبيق حتى تنتهي جلسة المذاكرة.": "App cannot be closed until the focus session finishes.",
    "لا يمكن تصفير أو تخطي الجلسة قبل انتهاء المؤقت.": "Cannot reset or skip before the session finishes.",
    "لا يمكن إزالة تطبيق من الحظر قبل انتهاء الجلسة.": "Cannot unblock an app while session is locked.",
    "لا يمكن إزالة موقع من الحظر قبل انتهاء الجلسة.": "Cannot unblock a site while session is locked.",
    "مبارك! أنجزت المهمة": "Great Job! Task Completed",
    "مبارك! أنجزت المهمة كاملة": "Great Job! Main Task Completed",
    "أحسنت!": "Well done!",
    "مبارك! تقبّل الله منك": "Masha'Allah! May Allah accept",
    "مبارك! تقبّل الله صلاة الضحى": "Duha Prayer Recorded!",
    "صدقةٌ عن كل مِفصل في جسدك — بارك الله في يومك.": "May Allah accept your Duha prayer and bless your day.",
    "تقبّل الله صلاة الشفع": "Shaf' Prayer Recorded!",
    "بارك الله في قيامك وزادك خشوعاً وقرباً.": "May Allah accept your night prayer.",
    "مبارك! تقبّل الله صلاة الوتر": "Witr Prayer Recorded!",
    "ختامٌ مبارك ليومك — نفع الله بك وتقبّل منك.": "A blessed close to your day.",
    "مبارك! تقبّل الله التراويح": "Taraweeh Recorded!",
    "من قام رمضان إيماناً واحتساباً غُفر له ما تقدّم من ذنبه.": "May Allah accept your Qiyam in Ramadan.",
    "مبارك! تقبّل الله وِردك": "Daily Wird Completed!",
    "أتممت وِرد القرآن اليوم — بارك الله لك في وقتك وعلمك 🌿": "May Allah bless your Quran recitation and knowledge 🌿",
    "تم تصدير النسخة الاحتياطية": "Backup Exported",
    "تم حفظ ملف بياناتك بنجاح.": "Your backup file has been saved.",
    "تم استيراد البيانات": "Data Imported",
    "تم دمج البيانات بنجاح": "Data Merged Successfully",
    "تمت استعادة مهامك ووردك وإعداداتك بنجاح.": "Your tasks, Wird, stats and settings have been updated.",
    "تعذر الاستيراد": "Import Failed",
    "تأكد من اختيار ملف نسخة احتياطية صحيح (.json).": "Please select a valid .json backup file.",
    "صلِّ على محمد ﷺ": "Send Blessings Upon Prophet Muhammad ﷺ",
    "تذكير سورة الكهف": "Surah Al-Kahf Reminder",
    "رمضان مبارك 🌙": "Ramadan Mubarak 🌙",
    "أهلاً بشهر القرآن والطاعات — بارك الله لكم في رمضان وتقبّل صيامكم وقيامكم.": "Welcome to Ramadan — may Allah bless your fasting, prayers and focus.",
    "عيد فطر مبارك ✨": "Eid Al-Fitr Mubarak ✨",
    "تقبّل الله منا ومنكم الصيام والقيام — كل عام وأنتم بخير.": "Taqabbal Allahu minna wa minkum — Eid Mubarak!",
    "عيد أضحى مبارك ✨": "Eid Al-Adha Mubarak ✨",
    "كل عام وأنتم بخير — تقبّل الله طاعاتكم وأعاده عليكم باليُمن والبركات.": "Eid Mubarak — may Allah accept your righteous deeds.",
    "تم تحديد موقعك": "Location Detected",
    "تعذر تحديد الموقع تلقائياً": "Could not auto-detect location",
    "تعذر العثور على المدينة": "City Not Found",
    "تأكد من كتابة اسم المدينة والدولة بشكل صحيح (مثل London, UK).": "Check city/country spelling (e.g. London, UK).",
    "طيّ الكل": "Collapse All",
    "فتح الكل": "Expand All"
  };

  function tr(arText, enText) {
    return window.__SAKINA_LANG === "en" ? enText : arText;
  }

  function translateExact(text) {
    if (window.__SAKINA_LANG !== "en" || !text) return text;
    if (EXACT_PHRASE_EN[text]) return EXACT_PHRASE_EN[text];
    if (text.startsWith("لقد صليت صلاة ")) {
      return `Logged ${text.replace("لقد صليت صلاة ", "")} prayer.`;
    }
    if (text.startsWith("حان الآن موعد صلاة ")) {
      return `It is now time for ${text.replace("حان الآن موعد صلاة ", "")} prayer`;
    }
    if (text.startsWith("اقترب موعد صلاة ")) {
      return `${text.replace("اقترب موعد صلاة ", "")} prayer is in 10 minutes`;
    }
    if (text.startsWith("لقد انتهيت من قراءة ")) {
      return "You completed this entire Adhkar section.";
    }
    if (text.startsWith("مبارك! صليت على النبي ﷺ ١٠٠ مرة")) {
      return "Masha'Allah! 100 Salawat upon Prophet Muhammad ﷺ";
    }
    if (text.startsWith("جزء اليوم — الجزء")) {
      return "Today's Ramadan Juz";
    }
    if (text.startsWith("تم حفظ علامة الوقوف")) {
      return "Mushaf Bookmark Saved";
    }
    return text;
  }

  function saveOriginal(el, attrKey, val) {
    if (!el.dataset[attrKey]) {
      el.dataset[attrKey] = val;
    }
  }

  function applyStatic(lang) {
    const isEn = lang === "en";
    window.__SAKINA_LANG = isEn ? "en" : "ar";
    document.documentElement.lang = isEn ? "en" : "ar";
    document.documentElement.dir = isEn ? "ltr" : "rtl";
    document.title = isEn ? "Sakina | Calm Focus & Remembrance" : "سكينة | تركيز وذكر";

    Object.entries(ID_TEXT_EN).forEach(([id, enVal]) => {
      const node = document.getElementById(id);
      if (!node) return;
      saveOriginal(node, "arText", node.textContent);
      node.textContent = isEn ? enVal : node.dataset.arText;
    });

    Object.entries(ID_PLACEHOLDER_EN).forEach(([id, enVal]) => {
      const node = document.getElementById(id);
      if (!node) return;
      saveOriginal(node, "arPh", node.getAttribute("placeholder") || "");
      node.setAttribute("placeholder", isEn ? enVal : node.dataset.arPh);
    });

    Object.entries(ID_TITLE_EN).forEach(([id, enVal]) => {
      const node = document.getElementById(id);
      if (!node) return;
      saveOriginal(node, "arTitle", node.getAttribute("title") || "");
      node.setAttribute("title", isEn ? enVal : node.dataset.arTitle);
    });

    SELECTOR_TEXT_EN.forEach(([sel, enVal]) => {
      const node = document.querySelector(sel);
      if (!node) return;
      const isHtml = enVal.includes("<");
      if (isHtml) {
        saveOriginal(node, "arHtml", node.innerHTML);
        node.innerHTML = isEn ? enVal : node.dataset.arHtml;
      } else {
        saveOriginal(node, "arText", node.textContent);
        node.textContent = isEn ? enVal : node.dataset.arText;
      }
    });

    document.querySelectorAll("#select-city option, #welcome-city-select option").forEach((opt) => {
      saveOriginal(opt, "arText", opt.textContent);
      if (isEn && CITY_LABELS_EN[opt.value]) {
        opt.textContent = CITY_LABELS_EN[opt.value];
      } else if (!isEn) {
        opt.textContent = opt.dataset.arText;
      }
    });

    const langBtn = document.getElementById("btn-lang");
    if (langBtn) {
      langBtn.textContent = isEn ? "ع" : "EN";
    }
  }

  const ADHKAR_TEXT_EN = {
    m1: "Ayat al-Kursi: Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence...",
    m2: "Al-Mu'awwidhat: Surah Al-Ikhlas, Al-Falaq, and An-Nas (3 times each)",
    m3: "We have reached the morning and at this very time all sovereignty belongs to Allah; all praise is for Allah, none has the right to be worshipped except Allah alone, without partner.",
    m4: "O Allah, indeed I ask You for beneficial knowledge, goodly (halal) provision, and accepted deeds.",
    m5: "Master Supplication for Forgiveness: O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant...",
    m6: "In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
    m7: "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad ﷺ as my Prophet.",
    m8: "Allah is sufficient for me; there is no deity except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.",
    m9: "O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all of my affairs and do not leave me to myself even for the blink of an eye.",
    m10: "Glory be to Allah and praise Him, by the number of His creation, His own pleasure, the weight of His Throne, and the ink of His words.",
    m11: "None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things Omnipotent.",
    m12: "Glory be to Allah and praise Him.",
    m13: "I seek forgiveness from Allah the Almighty and repent to Him.",
    e1: "Ayat al-Kursi: Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence...",
    e2: "Al-Mu'awwidhat: Surah Al-Ikhlas, Al-Falaq, and An-Nas (3 times each)",
    e3: "We have reached the evening and at this very time all sovereignty belongs to Allah; all praise is for Allah, none has the right to be worshipped except Allah alone, without partner.",
    e4: "Master Supplication for Forgiveness: O Allah, You are my Lord, none has the right to be worshipped except You...",
    e5: "In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
    e6: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
    e7: "Allah is sufficient for me; there is no deity except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.",
    e8: "O Allah, send peace and blessings upon our Prophet Muhammad ﷺ.",
    e9: "None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things Omnipotent.",
    e10: "Glory be to Allah and praise Him.",
    e11: "I seek forgiveness from Allah the Almighty and repent to Him.",
    p1: "I seek forgiveness from Allah (3x). O Allah, You are Peace and from You comes peace; blessed are You, O Possessor of Majesty and Honor.",
    p2: "SubhanAllah (Glory be to Allah)",
    p3: "Alhamdulillah (All praise is for Allah)",
    p4: "Allahu Akbar (Allah is the Greatest)",
    p5: "None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things Omnipotent.",
    p6: "Ayat al-Kursi (after every obligatory prayer)",
    p7: "O Allah, help me to remember You, thank You, and worship You in the best manner.",
    s1: "Ayat al-Kursi (protection from Allah until morning)",
    s2: "Blow gently into cupped palms after reciting Al-Ikhlas, Al-Falaq, and An-Nas and wipe over the body (3x).",
    s3: "In Your Name, my Lord, I lie down, and in Your Name I rise...",
    s4: "Bedtime Tasbeeh: SubhanAllah (33), Alhamdulillah (33), Allahu Akbar (34).",
    s5: "O Allah, protect me from Your punishment on the Day You resurrect Your servants.",
    t1: "SubhanAllah wa bihamdihi (Glory be to Allah and praise Him)",
    t2: "SubhanAllah wa bihamdihi, SubhanAllah al-Azim",
    t3: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir",
    t4: "Astaghfirullah al-Azim wa atubu ilayh",
    t5: "La hawla wa la quwwata illa billah (There is no might nor power except through Allah)",
    t6: "Allahumma salli wa sallim wa barik 'ala nabiyyina Muhammad ﷺ",
    se1: "My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue so they may understand my speech.",
    se2: "O Allah, there is no ease except in what You have made easy, and You make the difficulty easy if You will.",
    se3: "O Allah, benefit me with what You have taught me, teach me what will benefit me, and increase me in knowledge.",
    se4: "O Allah, I ask You for beneficial knowledge, goodly provision, and accepted deeds.",
    se5: "O Allah, I ask You for the understanding of the Prophets and memory of the Messengers; fill our tongues with Your remembrance and our hearts with Your awe.",
    se6: "O Allah, I entrust to You what I have read, memorized, and learned; return it to me when I need it, for You are over all things Omnipotent.",
    se7: "My Lord, cause me to enter a sound entrance and exit a sound exit, and grant me from Yourself a supporting authority.",
    se8: "O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all my affairs and do not leave me to myself even for the blink of an eye.",
    se9: "My success is only through Allah; upon Him I have relied, and to Him I turn.",
    se10: "There is no deity except You; exalted are You — indeed, I have been of the wrongdoers.",
    se11: "Allah is sufficient for me; there is no deity except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.",
    rep1: "O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me — for none forgives sins except You.",
    rep2: "I seek forgiveness from Allah the Almighty, besides whom there is no deity, the Ever-Living, the Sustainer, and I repent to Him.",
    rep3: "Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.",
    rep4: "There is no deity except You; exalted are You — indeed, I have been of the wrongdoers.",
    rep5: "My Lord, indeed I have wronged myself, so forgive me.",
    rep6: "O Allah, forgive me all my sins: the small and the great, the first and the last, the open and the secret.",
    rep7: "O Allah, I have wronged myself greatly and none forgives sins except You; so grant me forgiveness from You and have mercy on me — You are the Most Forgiving, Most Merciful.",
    rep8: "My Lord, forgive me and accept my repentance; indeed, You are the Accepter of Repentance, the Most Merciful.",
    w1: "O Allah, I seek refuge in You from anxiety and sorrow, from weakness and laziness, from miserliness and cowardice, from the burden of debt and from being overpowered by people.",
    w2: "O Allah, I ask You for beneficial knowledge, goodly (halal) provision, and accepted deeds.",
    w3: "Allah is sufficient for me; there is no deity except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.",
    w4: "O Ever-Living, O Sustainer, in Your mercy I seek relief; rectify all my affairs and do not leave me to myself even for the blink of an eye.",
    w5: "O Allah, suffice me with Your halal over Your haram, and enrich me by Your bounty from anyone besides You.",
    w6: "O Allah, bless my time and effort, and grant me sincerity and excellence in my work.",
    w7: "There is no might nor power except through Allah, the Most High, the Most Great."
  };

  window.SAKINA_I18N = {
    applyStatic,
    tr,
    translateExact,
    PRAYER_NAMES_EN,
    RECITER_NAMES_EN,
    ADHKAR_NOTES_EN,
    ADHKAR_TEXT_EN,
    STUDY_REMINDERS_EN,
    CITY_LABELS_EN
  };
})();
