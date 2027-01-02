(function () {
  "use strict";

  const DB_NAME = "sakina_notes_db";
  const DB_VERSION = 1;
  const STORE_FOLDERS = "folders";
  const STORE_NOTES = "notes";

  const FOLDER_COLORS = ["#52b788", "#d4af37", "#5b9bd5", "#e07a5f", "#9b72cf", "#4ea8de"];
  const FOLDER_ICONS = ["📓", "🧪", "🩺", "📐", "📖", "💡"];

  let dbPromise = null;
  let activeFolderId = null;
  let activeNoteId = null;
  let foldersCache = [];
  let notesCache = [];
  let saveTimer = null;
  let initialized = false;

  const isEn = () => window.__SAKINA_LANG === "en";
  const tr = (ar, en) => (isEn() ? en : ar);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
          db.createObjectStore(STORE_FOLDERS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_NOTES)) {
          const ns = db.createObjectStore(STORE_NOTES, { keyPath: "id" });
          ns.createIndex("folderId", "folderId", { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function idbGetAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxW = 1080;
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/webp", 0.78);
          resolve(dataUrl.startsWith("data:image/webp") ? dataUrl : canvas.toDataURL("image/jpeg", 0.8));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function seedIfEmpty() {
    foldersCache = await idbGetAll(STORE_FOLDERS);
    notesCache = await idbGetAll(STORE_NOTES);
    if (foldersCache.length === 0) {
      const defFolder = {
        id: "folder_general",
        name: tr("ملاحظات المذاكرة", "Study Notes"),
        color: "#52b788",
        icon: "📓",
        createdAt: Date.now()
      };
      await idbPut(STORE_FOLDERS, defFolder);
      foldersCache = [defFolder];

      const defNote = {
        id: uid(),
        folderId: defFolder.id,
        title: tr("ملخص اليوم", "Today's Summary"),
        contentHtml: tr(
          "<p>ابدأ بكتابة ملخصاتك هنا — يمكنك تغيير شكل الورقة (مسطّرة / مربعات / نقط)، اختيار الخط ولون الورقة، أو لصق صور المحاضرات مباشرة.</p>",
          "<p>Start writing your study notes here — customize paper style (ruled / grid / dots), font & paper tone, or insert/paste lecture images directly.</p>"
        ),
        paperType: "ruled",
        paperTone: "cream",
        fontFamily: "tajawal",
        fontSize: 17,
        updatedAt: Date.now()
      };
      await idbPut(STORE_NOTES, defNote);
      notesCache = [defNote];
    }
  }

  const $ = (id) => document.getElementById(id);

  function setSaveStatus(text) {
    const el = $("notes-save-status");
    if (el) el.textContent = text;
  }

  function applyPaperAppearance(note) {
    const paper = $("notes-paper-surface");
    const editor = $("notes-editor-body");
    if (!paper || !editor || !note) return;

    paper.dataset.paper = note.paperType || "ruled";
    paper.dataset.tone = note.paperTone || "cream";
    paper.dataset.font = note.fontFamily || "tajawal";
    editor.style.fontSize = `${note.fontSize || 17}px`;

    const selType = $("notes-paper-type");
    const selTone = $("notes-paper-tone");
    const selFont = $("notes-font-family");
    if (selType) selType.value = note.paperType || "ruled";
    if (selTone) selTone.value = note.paperTone || "cream";
    if (selFont) selFont.value = note.fontFamily || "tajawal";
  }

  function renderFolders(filterQuery = "") {
    const grid = $("notes-folders-grid");
    if (!grid) return;
    const q = filterQuery.trim().toLowerCase();
    grid.innerHTML = "";

    if (q) {
      const matched = notesCache.filter((n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.contentHtml || "").replace(/<[^>]+>/g, " ").toLowerCase().includes(q)
      );
      if (matched.length === 0) {
        grid.innerHTML = `<p class="muted-text">${tr("لا توجد ملاحظات مطابقة.", "No matching notes.")}</p>`;
        return;
      }
      matched.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).forEach((n) => {
        const folder = foldersCache.find((f) => f.id === n.folderId);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "notes-folder-card notes-search-hit";
        card.style.setProperty("--folder-color", (folder && folder.color) || "#52b788");
        card.innerHTML = `
          <div class="notes-folder-top">
            <span class="notes-folder-icon">${(folder && folder.icon) || "📄"}</span>
            <span class="notes-folder-count">${folder ? folder.name : ""}</span>
          </div>
          <strong class="notes-folder-name">${escapeHtml(n.title || tr("بدون عنوان", "Untitled"))}</strong>
        `;
        card.addEventListener("click", () => openFolder(n.folderId, n.id));
        grid.appendChild(card);
      });
      return;
    }

    foldersCache.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).forEach((f) => {
      const count = notesCache.filter((n) => n.folderId === f.id).length;
      const card = document.createElement("div");
      card.className = "notes-folder-card";
      card.style.setProperty("--folder-color", f.color || "#52b788");
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.innerHTML = `
        <div class="notes-folder-top">
          <span class="notes-folder-icon">${f.icon || "📓"}</span>
          <div class="notes-folder-actions">
            <span class="notes-folder-count">${count} ${tr("صفحة", "pages")}</span>
            ${foldersCache.length > 1 ? `<button type="button" class="notes-folder-del" title="${tr("حذف المجلد", "Delete folder")}">×</button>` : ""}
          </div>
        </div>
        <strong class="notes-folder-name">${escapeHtml(f.name)}</strong>
      `;
      card.addEventListener("click", (e) => {
        if (e.target.closest(".notes-folder-del")) return;
        openFolder(f.id);
      });
      const delBtn = card.querySelector(".notes-folder-del");
      if (delBtn) {
        delBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!window.confirm(tr(`حذف مجلد "${f.name}" بكل صفحاته؟`, `Delete folder "${f.name}" and its notes?`))) return;
          const toDel = notesCache.filter((n) => n.folderId === f.id);
          for (const n of toDel) await idbDelete(STORE_NOTES, n.id);
          await idbDelete(STORE_FOLDERS, f.id);
          notesCache = notesCache.filter((n) => n.folderId !== f.id);
          foldersCache = foldersCache.filter((x) => x.id !== f.id);
          renderFolders();
        });
      }
      grid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function openFolder(folderId, targetNoteId = null) {
    activeFolderId = folderId;
    const foldersView = $("notes-folders-view");
    const wsView = $("notes-workspace-view");
    if (foldersView) foldersView.classList.add("hidden");
    if (wsView) wsView.classList.remove("hidden");

    const folder = foldersCache.find((f) => f.id === folderId);
    const titleEl = $("notes-active-folder-name");
    if (titleEl && folder) titleEl.textContent = `${folder.icon || "📓"} ${folder.name}`;

    const folderNotes = notesCache
      .filter((n) => n.folderId === folderId)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    if (targetNoteId && folderNotes.some((n) => n.id === targetNoteId)) {
      activeNoteId = targetNoteId;
    } else if (folderNotes.length > 0) {
      activeNoteId = folderNotes[0].id;
    } else {
      activeNoteId = null;
    }

    renderFolderNotesList();
    loadActiveNoteIntoEditor();
  }

  function renderFolderNotesList() {
    const listEl = $("notes-pages-list");
    if (!listEl) return;
    const folderNotes = notesCache
      .filter((n) => n.folderId === activeFolderId)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    listEl.innerHTML = "";
    if (folderNotes.length === 0) {
      listEl.innerHTML = `<p class="muted-text" style="padding:8px">${tr("اضغط + صفحة جديدة للبدء", "Tap + New Page to start")}</p>`;
      return;
    }

    folderNotes.forEach((n) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `notes-page-item${n.id === activeNoteId ? " active" : ""}`;
      const plain = (n.contentHtml || "").replace(/<[^>]+>/g, " ").trim().slice(0, 42);
      btn.innerHTML = `
        <strong>${escapeHtml(n.title || tr("صفحة جديدة", "New Page"))}</strong>
        <span>${escapeHtml(plain || tr("صفحة فارغة", "Empty page"))}</span>
      `;
      btn.addEventListener("click", () => {
        flushPendingSave();
        activeNoteId = n.id;
        renderFolderNotesList();
        loadActiveNoteIntoEditor();
      });
      listEl.appendChild(btn);
    });
  }

  function loadActiveNoteIntoEditor() {
    const titleInput = $("notes-editor-title");
    const editor = $("notes-editor-body");
    const paper = $("notes-paper-surface");
    const delBtn = $("btn-delete-note");
    const note = notesCache.find((n) => n.id === activeNoteId);

    if (!note) {
      if (titleInput) { titleInput.value = ""; titleInput.disabled = true; }
      if (editor) { editor.innerHTML = ""; editor.contentEditable = "false"; }
      if (paper) paper.classList.add("is-empty");
      if (delBtn) delBtn.disabled = true;
      setSaveStatus("");
      return;
    }

    if (paper) paper.classList.remove("is-empty");
    if (delBtn) delBtn.disabled = false;
    if (titleInput) { titleInput.disabled = false; titleInput.value = note.title || ""; }
    if (editor) {
      editor.contentEditable = "true";
      editor.innerHTML = note.contentHtml || "";
    }
    renderFloatingImages(note);
    applyPaperAppearance(note);
    setSaveStatus(tr("محفوظ ✓", "Saved ✓"));
  }

  function renderFloatingImages(note) {
    const layer = $("notes-floating-layer");
    if (!layer) return;
    layer.innerHTML = "";
    const imgs = (note && Array.isArray(note.floatingImages)) ? note.floatingImages : [];
    imgs.forEach((item) => {
      const box = document.createElement("div");
      box.className = "note-float-img";
      box.style.left = `${Number(item.x || 24)}px`;
      box.style.top = `${Number(item.y || 24)}px`;
      box.style.width = `${Number(item.w || 220)}px`;
      box.innerHTML = `
        <img src="${item.src}" alt="note-image" draggable="false" />
        <button type="button" class="note-float-del" title="${tr("حذف الصورة", "Remove image")}">×</button>
        <span class="note-float-resize" title="${tr("اسحب لتغيير الحجم", "Drag to resize")}">↘</span>
      `;

      box.querySelector(".note-float-del").addEventListener("click", (e) => {
        e.stopPropagation();
        note.floatingImages = (note.floatingImages || []).filter((x) => x.id !== item.id);
        renderFloatingImages(note);
        scheduleSave();
      });

      const resizeHandle = box.querySelector(".note-float-resize");
      resizeHandle.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        e.preventDefault();
        box.classList.add("is-selected");
        const startX = e.clientX;
        const startW = Number(item.w || box.offsetWidth || 220);
        const onMove = (ev) => {
          const nextW = Math.max(80, Math.min(680, startW + (ev.clientX - startX)));
          item.w = Math.round(nextW);
          box.style.width = `${item.w}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          scheduleSave();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      box.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".note-float-del") || e.target.closest(".note-float-resize")) return;
        e.preventDefault();
        layer.querySelectorAll(".note-float-img.is-selected").forEach((el) => {
          if (el !== box) el.classList.remove("is-selected");
        });
        box.classList.add("is-selected");
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = Number(item.x || 24);
        const origY = Number(item.y || 24);
        const onMove = (ev) => {
          const maxW = Math.max(40, layer.clientWidth - box.offsetWidth);
          const maxH = Math.max(40, layer.clientHeight - 40);
          item.x = Math.max(0, Math.min(maxW, Math.round(origX + (ev.clientX - startX))));
          item.y = Math.max(0, Math.min(maxH, Math.round(origY + (ev.clientY - startY))));
          box.style.left = `${item.x}px`;
          box.style.top = `${item.y}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          scheduleSave();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      layer.appendChild(box);
    });
  }

  function flushPendingSave() {
    clearTimeout(saveTimer);
    const note = notesCache.find((n) => n.id === activeNoteId);
    const titleInput = $("notes-editor-title");
    const editor = $("notes-editor-body");
    if (!note || !titleInput || !editor) return;
    note.title = titleInput.value.trim() || tr("بدون عنوان", "Untitled");
    note.contentHtml = editor.innerHTML;
    note.updatedAt = Date.now();
    idbPut(STORE_NOTES, note).catch(() => {});
  }

  function scheduleSave() {
    setSaveStatus(tr("جاري الحفظ...", "Saving..."));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const note = notesCache.find((n) => n.id === activeNoteId);
      const titleInput = $("notes-editor-title");
      const editor = $("notes-editor-body");
      if (!note || !titleInput || !editor) return;
      note.title = titleInput.value.trim() || tr("بدون عنوان", "Untitled");
      note.contentHtml = editor.innerHTML;
      note.updatedAt = Date.now();
      await idbPut(STORE_NOTES, note);
      renderFolderNotesList();
      setSaveStatus(tr("تم الحفظ ✓", "Saved ✓"));
    }, 320);
  }

  function toggleNewFolderForm(show) {
    const form = $("notes-new-folder-form");
    const inp = $("input-new-folder-name");
    if (!form) return;
    form.classList.toggle("hidden", !show);
    if (show && inp) {
      inp.value = "";
      inp.focus();
    }
  }

  async function createNewFolderWithName(rawName) {
    const name = String(rawName || "").trim();
    if (!name) return;
    const idx = foldersCache.length % FOLDER_COLORS.length;
    const folder = {
      id: "fld_" + uid(),
      name,
      color: FOLDER_COLORS[idx],
      icon: FOLDER_ICONS[idx],
      createdAt: Date.now()
    };
    await idbPut(STORE_FOLDERS, folder);
    foldersCache.push(folder);
    toggleNewFolderForm(false);
    renderFolders();
    openFolder(folder.id);
    await createNewNote();
  }

  async function createNewNote() {
    if (!activeFolderId) return;
    flushPendingSave();
    const prevNote = notesCache.find((n) => n.id === activeNoteId);
    const note = {
      id: "nt_" + uid(),
      folderId: activeFolderId,
      title: tr("صفحة جديدة", "New Page"),
      contentHtml: "<p></p>",
      paperType: (prevNote && prevNote.paperType) || "ruled",
      paperTone: (prevNote && prevNote.paperTone) || "cream",
      fontFamily: (prevNote && prevNote.fontFamily) || "tajawal",
      fontSize: (prevNote && prevNote.fontSize) || 17,
      updatedAt: Date.now()
    };
    await idbPut(STORE_NOTES, note);
    notesCache.push(note);
    activeNoteId = note.id;
    renderFolderNotesList();
    loadActiveNoteIntoEditor();
    const titleInput = $("notes-editor-title");
    if (titleInput) { titleInput.focus(); titleInput.select(); }
  }

  function appendImageElement(src) {
    const note = notesCache.find((n) => n.id === activeNoteId);
    if (!note || !src) return;
    if (!Array.isArray(note.floatingImages)) note.floatingImages = [];
    const offset = (note.floatingImages.length % 5) * 26;
    note.floatingImages.push({
      id: "img_" + uid(),
      src,
      x: 24 + offset,
      y: 24 + offset,
      w: 220
    });
    renderFloatingImages(note);
    scheduleSave();
  }

  async function insertCompressedImage(file) {
    if (!file || !activeNoteId) return;
    try {
      setSaveStatus(tr("جاري ضغط الصورة...", "Compressing image..."));
      const dataUrl = await compressImageFile(file);
      appendImageElement(dataUrl);
    } catch {
      setSaveStatus(tr("تعذر إدراج الصورة", "Image error"));
    }
  }

  async function insertImageFromUrl(url) {
    if (!url || !activeNoteId) return;
    if (url.startsWith("data:image/")) {
      appendImageElement(url);
      return;
    }
    try {
      setSaveStatus(tr("جاري جلب الصورة...", "Loading image..."));
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.type && blob.type.startsWith("image/")) {
          const dataUrl = await compressImageFile(blob);
          appendImageElement(dataUrl);
          return;
        }
      }
    } catch {
      // CORS blocked — embed URL directly as fallback
    }
    appendImageElement(url);
  }

  function refreshLang() {
    const setTxt = (id, ar, enTxt) => { const n = $(id); if (n) n.textContent = tr(ar, enTxt); };
    setTxt("notes-folders-title", "دفتر المذاكرة والمجلدات", "Study Notebook & Folders");
    setTxt("btn-new-folder", "+ مجلد جديد", "+ New Folder");
    setTxt("btn-confirm-new-folder", "إنشاء", "Create");
    setTxt("btn-cancel-new-folder", "إلغاء", "Cancel");
    setTxt("btn-back-folders", "← المجلدات", "← Folders");
    setTxt("btn-new-note", "+ صفحة جديدة", "+ New Page");
    setTxt("btn-note-img", "🖼 صورة", "🖼 Image");
    setTxt("notes-ai-title", "✨ مساعد المذاكرة (Gemini AI)", "✨ Study Assistant (Gemini AI)");
    setTxt("btn-note-ai-key", "🔑 مفتاح API", "🔑 API Key");
    setTxt("btn-save-gemini-key", "حفظ", "Save");
    setTxt("btn-ai-write-topic", "✍️ اكتب شرح + رسمة بالدفتر", "✍️ Write Lesson + Diagram");
    setTxt("btn-ai-mindmap", "🧠 مايند ماب", "🧠 Mind Map");
    setTxt("btn-ai-summarize", "📝 لخّص الصفحة", "📝 Summarize");
    setTxt("btn-ai-explain", "💡 اشرح ببساطة", "💡 Explain Simply");
    setTxt("btn-ai-quiz", "❓ كويز تفاعلي", "❓ Interactive Quiz");
    setTxt("btn-ai-upload-source", "📎 ارفع ملف / PDF", "📎 Upload File / PDF");
    setTxt("lbl-ai-web", "🌐 بحث Google", "🌐 Google Search");
    setTxt("btn-ai-send", "اسأل", "Ask");
    setTxt("btn-ai-insert", "↓ إدراج في الصفحة", "↓ Insert into Note");
    const aiInp = $("input-ai-prompt");
    if (aiInp) aiInp.placeholder = tr("اسأل Gemini عن أي حاجة في الصفحة أو الصور...", "Ask Gemini anything about this note...");
    const keyInp = $("input-gemini-key");
    if (keyInp) keyInp.placeholder = tr("الصق مفتاح Google Gemini المجاني...", "Paste your free Google Gemini API key...");

    const folderInp = $("input-new-folder-name");
    if (folderInp) folderInp.placeholder = tr("اسم المجلد الجديد (مثل: كيمياء، أحياء)...", "New folder name (e.g. Chemistry)...");

    const search = $("notes-search-input");
    if (search) search.placeholder = tr("ابحث في جميع الملاحظات...", "Search all notes...");
    const titleIn = $("notes-editor-title");
    if (titleIn) titleIn.placeholder = tr("عنوان الصفحة...", "Page title...");

    const pt = $("notes-paper-type");
    if (pt && pt.options.length >= 4) {
      pt.options[0].textContent = tr("مسطّرة", "Ruled");
      pt.options[1].textContent = tr("مربعات", "Grid");
      pt.options[2].textContent = tr("نقطية", "Dotted");
      pt.options[3].textContent = tr("سادة", "Blank");
    }
    const tone = $("notes-paper-tone");
    if (tone && tone.options.length >= 3) {
      tone.options[0].textContent = tr("ورق كريمي", "Cream Paper");
      tone.options[1].textContent = tr("ورق داكن", "Dark Paper");
      tone.options[2].textContent = tr("ورق أبيض", "White Paper");
    }
    if (initialized) {
      if ($("notes-folders-view") && !$("notes-folders-view").classList.contains("hidden")) {
        renderFolders(search ? search.value : "");
      } else {
        renderFolderNotesList();
      }
    }
  }

  async function initNotes() {
    if (initialized) return;
    initialized = true;
    await seedIfEmpty();
    refreshLang();
    renderFolders();

    const btnNewFolder = $("btn-new-folder");
    const newFolderForm = $("notes-new-folder-form");
    const newFolderInput = $("input-new-folder-name");
    const btnCancelNewFolder = $("btn-cancel-new-folder");
    if (btnNewFolder) {
      btnNewFolder.addEventListener("click", () => {
        const isHidden = newFolderForm ? newFolderForm.classList.contains("hidden") : true;
        toggleNewFolderForm(isHidden);
      });
    }
    if (btnCancelNewFolder) {
      btnCancelNewFolder.addEventListener("click", () => toggleNewFolderForm(false));
    }
    if (newFolderForm) {
      newFolderForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (newFolderInput && newFolderInput.value.trim()) {
          createNewFolderWithName(newFolderInput.value);
        }
      });
    }

    const search = $("notes-search-input");
    if (search) {
      search.addEventListener("input", () => renderFolders(search.value));
    }

    const btnBack = $("btn-back-folders");
    if (btnBack) {
      btnBack.addEventListener("click", () => {
        flushPendingSave();
        $("notes-workspace-view").classList.add("hidden");
        $("notes-folders-view").classList.remove("hidden");
        renderFolders(search ? search.value : "");
      });
    }

    const btnNewNote = $("btn-new-note");
    if (btnNewNote) btnNewNote.addEventListener("click", createNewNote);

    const btnDelNote = $("btn-delete-note");
    if (btnDelNote) {
      btnDelNote.addEventListener("click", async () => {
        const note = notesCache.find((n) => n.id === activeNoteId);
        if (!note) return;
        if (!window.confirm(tr(`حذف صفحة "${note.title}"؟`, `Delete note "${note.title}"?`))) return;
        await idbDelete(STORE_NOTES, note.id);
        notesCache = notesCache.filter((n) => n.id !== note.id);
        const remaining = notesCache.filter((n) => n.folderId === activeFolderId);
        activeNoteId = remaining.length ? remaining[0].id : null;
        renderFolderNotesList();
        loadActiveNoteIntoEditor();
      });
    }

    const titleIn = $("notes-editor-title");
    const editor = $("notes-editor-body");
    if (titleIn) titleIn.addEventListener("input", scheduleSave);
    if (editor) {
      editor.addEventListener("input", scheduleSave);
      editor.addEventListener("click", (e) => {
        const rm = e.target.closest(".note-img-remove");
        if (rm) {
          const wrap = rm.closest(".note-img-wrap");
          if (wrap) wrap.remove();
          scheduleSave();
          return;
        }
        const wBtn = e.target.closest("[data-img-w]");
        if (wBtn) {
          const wrap = wBtn.closest(".note-img-wrap");
          if (wrap) {
            wrap.style.width = wBtn.dataset.imgW;
            scheduleSave();
          }
          return;
        }
        const aBtn = e.target.closest("[data-img-align]");
        if (aBtn) {
          const wrap = aBtn.closest(".note-img-wrap");
          if (wrap) {
            wrap.dataset.align = aBtn.dataset.imgAlign;
            scheduleSave();
          }
          return;
        }
        const wrap = e.target.closest(".note-img-wrap");
        editor.querySelectorAll(".note-img-wrap.is-selected").forEach((el) => {
          if (el !== wrap) el.classList.remove("is-selected");
        });
        if (wrap) wrap.classList.toggle("is-selected");
      });
      editor.addEventListener("dragover", (e) => {
        e.preventDefault();
        editor.classList.add("is-dragover");
      });
      editor.addEventListener("dragleave", () => {
        editor.classList.remove("is-dragover");
      });
      editor.addEventListener("drop", (e) => {
        e.preventDefault();
        editor.classList.remove("is-dragover");
        const dt = e.dataTransfer;
        if (!dt) return;
        if (dt.files && dt.files.length > 0) {
          for (const f of dt.files) {
            if (f.type && f.type.startsWith("image/")) {
              insertCompressedImage(f);
            }
          }
          return;
        }
        const html = dt.getData("text/html") || "";
        const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m && m[1]) {
          insertImageFromUrl(m[1]);
          return;
        }
        const uri = (dt.getData("text/uri-list") || dt.getData("text/plain") || "").trim();
        if (/^(https?:\/\/|data:image\/)/i.test(uri)) {
          insertImageFromUrl(uri);
        }
      });
      editor.addEventListener("paste", (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (const item of items) {
          if (item.type && item.type.startsWith("image/")) {
            e.preventDefault();
            const f = item.getAsFile();
            if (f) insertCompressedImage(f);
            return;
          }
        }
      });
    }

    const updateNoteMeta = (patch) => {
      const note = notesCache.find((n) => n.id === activeNoteId);
      if (!note) return;
      Object.assign(note, patch, { updatedAt: Date.now() });
      applyPaperAppearance(note);
      idbPut(STORE_NOTES, note).catch(() => {});
    };

    const selType = $("notes-paper-type");
    const selTone = $("notes-paper-tone");
    const selFont = $("notes-font-family");
    if (selType) selType.addEventListener("change", () => updateNoteMeta({ paperType: selType.value }));
    if (selTone) selTone.addEventListener("change", () => updateNoteMeta({ paperTone: selTone.value }));
    if (selFont) selFont.addEventListener("change", () => updateNoteMeta({ fontFamily: selFont.value }));

    const btnFontDec = $("btn-note-font-dec");
    const btnFontInc = $("btn-note-font-inc");
    if (btnFontDec) {
      btnFontDec.addEventListener("click", () => {
        const note = notesCache.find((n) => n.id === activeNoteId);
        if (!note) return;
        updateNoteMeta({ fontSize: Math.max(13, (note.fontSize || 17) - 1) });
      });
    }
    if (btnFontInc) {
      btnFontInc.addEventListener("click", () => {
        const note = notesCache.find((n) => n.id === activeNoteId);
        if (!note) return;
        updateNoteMeta({ fontSize: Math.min(26, (note.fontSize || 17) + 1) });
      });
    }

    document.querySelectorAll("[data-note-cmd]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cmd = btn.dataset.noteCmd;
        if (editor) editor.focus();
        if (cmd === "bold") document.execCommand("bold");
        else if (cmd === "list") document.execCommand("insertUnorderedList");
        else if (cmd === "highlight") {
          document.execCommand("hiliteColor", false, "rgba(212, 175, 55, 0.35)");
        } else if (cmd === "heading") {
          document.execCommand("formatBlock", false, "h3");
        }
        scheduleSave();
      });
    });

    const imgBtn = $("btn-note-img");
    const imgInput = $("input-note-img");
    if (imgBtn && imgInput) {
      imgBtn.addEventListener("click", () => imgInput.click());
      imgInput.addEventListener("change", () => {
        const f = imgInput.files && imgInput.files[0];
        if (f) insertCompressedImage(f);
        imgInput.value = "";
      });
    }

    // Google Gemini AI Study Assistant (BYOK)
    const GEMINI_KEY_STORAGE = "sakina_gemini_key";
    const btnAiToggle = $("btn-note-ai");
    const aiPanel = $("notes-ai-panel");
    const btnAiKeyToggle = $("btn-note-ai-key");
    const aiKeyRow = $("notes-ai-key-row");
    const inputGeminiKey = $("input-gemini-key");
    const btnSaveGeminiKey = $("btn-save-gemini-key");
    const linkGeminiKey = $("link-gemini-key");
    if (linkGeminiKey) {
      linkGeminiKey.addEventListener("click", (e) => {
        if (window.sakinaDesktop && typeof window.sakinaDesktop.openExternal === "function") {
          e.preventDefault();
          window.sakinaDesktop.openExternal("https://aistudio.google.com/apikey");
        }
      });
    }
    const aiForm = $("notes-ai-form");
    const inputAiPrompt = $("input-ai-prompt");
    const aiOutput = $("notes-ai-output");
    const aiResult = $("notes-ai-result");
    const btnAiInsert = $("btn-ai-insert");
    const btnAiUpload = $("btn-ai-upload-source");
    const inputAiSource = $("input-ai-source");
    const sourcesWrap = $("notes-ai-sources");
    const chkAiWeb = $("chk-ai-web-grounding");
    let attachedSources = [];

    function renderAttachedSources() {
      if (!sourcesWrap) return;
      sourcesWrap.innerHTML = "";
      sourcesWrap.classList.toggle("hidden", attachedSources.length === 0);
      attachedSources.forEach((src) => {
        const chip = document.createElement("span");
        chip.className = "notes-ai-source-chip";
        chip.innerHTML = `<span>📄 ${escapeHtml(src.name)}</span><button type="button">×</button>`;
        chip.querySelector("button").addEventListener("click", () => {
          attachedSources = attachedSources.filter((x) => x.id !== src.id);
          renderAttachedSources();
        });
        sourcesWrap.appendChild(chip);
      });
    }

    if (btnAiUpload && inputAiSource) {
      btnAiUpload.addEventListener("click", () => inputAiSource.click());
      inputAiSource.addEventListener("change", async () => {
        const files = Array.from(inputAiSource.files || []);
        for (const f of files.slice(0, 4)) {
          if (f.type && f.type.startsWith("image/")) {
            const dataUrl = await compressImageFile(f);
            const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (m) attachedSources.push({ id: uid(), name: f.name, kind: "inline", mime: m[1], data: m[2] });
          } else if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
            const b64 = await new Promise((res, rej) => {
              const r = new FileReader();
              r.onload = () => res(String(r.result || "").split(",")[1] || "");
              r.onerror = rej;
              r.readAsDataURL(f);
            });
            if (b64) attachedSources.push({ id: uid(), name: f.name, kind: "inline", mime: "application/pdf", data: b64 });
          } else {
            const txt = await f.text();
            attachedSources.push({ id: uid(), name: f.name, kind: "text", text: txt.slice(0, 24000) });
          }
        }
        renderAttachedSources();
        inputAiSource.value = "";
      });
    }

    if (btnAiToggle && aiPanel) {
      btnAiToggle.addEventListener("click", () => {
        const hidden = aiPanel.classList.toggle("hidden");
        if (!hidden && aiKeyRow) {
          const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE) || "";
          if (!savedKey) aiKeyRow.classList.remove("hidden");
        }
      });
    }
    if (btnAiKeyToggle && aiKeyRow) {
      btnAiKeyToggle.addEventListener("click", () => {
        const hidden = aiKeyRow.classList.toggle("hidden");
        if (!hidden && inputGeminiKey) {
          inputGeminiKey.value = localStorage.getItem(GEMINI_KEY_STORAGE) || "";
          inputGeminiKey.focus();
        }
      });
    }
    if (btnSaveGeminiKey && inputGeminiKey && aiKeyRow) {
      btnSaveGeminiKey.addEventListener("click", () => {
        const k = inputGeminiKey.value.trim();
        if (!k) return;
        localStorage.setItem(GEMINI_KEY_STORAGE, k);
        aiKeyRow.classList.add("hidden");
        if (aiResult && aiOutput) {
          aiOutput.classList.remove("hidden");
          aiResult.textContent = tr("✓ تم حفظ مفتاح Gemini على جهازك بنجاح.", "✓ Gemini API key saved locally.");
        }
      });
    }

    function renderInteractiveQuiz(questions) {
      if (!aiResult) return;
      aiResult.innerHTML = "";
      const list = document.createElement("div");
      list.className = "notes-quiz-list";
      questions.forEach((item, qi) => {
        const card = document.createElement("div");
        card.className = "notes-quiz-card";
        const qEl = document.createElement("div");
        qEl.className = "notes-quiz-q";
        qEl.textContent = `${qi + 1}. ${item.q || ""}`;
        const optsWrap = document.createElement("div");
        optsWrap.className = "notes-quiz-opts";
        const exp = document.createElement("div");
        exp.className = "muted-text hidden";
        exp.style.fontSize = "0.76rem";
        exp.textContent = item.explanation || "";

        (item.options || []).forEach((optTxt, oi) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "notes-quiz-opt";
          btn.textContent = optTxt;
          btn.addEventListener("click", () => {
            optsWrap.querySelectorAll("button").forEach((b, bi) => {
              b.disabled = true;
              if (bi === Number(item.answerIndex)) b.classList.add("is-right");
              else if (bi === oi) b.classList.add("is-wrong");
            });
            if (item.explanation) exp.classList.remove("hidden");
          });
          optsWrap.appendChild(btn);
        });
        card.append(qEl, optsWrap, exp);
        list.appendChild(card);
      });
      aiResult.appendChild(list);
    }

    async function callGeminiRaw(parts, useWebSearch = false) {
      const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || "").trim();
      if (!apiKey) {
        if (aiKeyRow) aiKeyRow.classList.remove("hidden");
        if (inputGeminiKey) inputGeminiKey.focus();
        return null;
      }
      const payload = { contents: [{ parts }] };
      if (useWebSearch) {
        payload.tools = [{ google_search: {} }];
      }
      const models = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
      let lastErr = null;
      for (const model of models) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }
        );
        const json = await res.json();
        if (res.ok) {
          return json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n").trim() || "";
        }
        lastErr = (json && json.error && json.error.message) || "API error";
      }
      throw new Error(lastErr || "API error");
    }

    async function askGemini(instruction, mode = "text") {
      const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || "").trim();
      if (!apiKey) {
        if (aiKeyRow) aiKeyRow.classList.remove("hidden");
        if (inputGeminiKey) inputGeminiKey.focus();
        if (aiOutput && aiResult) {
          aiOutput.classList.remove("hidden");
          aiResult.textContent = tr(
            "🔑 من فضلك الصق واحفظ مفتاح Google Gemini المجاني أولاً لتشغيل هذه الميزة.",
            "🔑 Please paste and save your free Google Gemini API key first."
          );
        }
        return;
      }
      const note = notesCache.find((n) => n.id === activeNoteId);
      const title = (note && note.title) || "";
      const plainText = (editor ? editor.innerText : "").trim();
      if (!aiOutput || !aiResult) return;

      aiOutput.classList.remove("hidden");
      aiResult.textContent = tr("⏳ جاري التحضير...", "⏳ Working on it...");

      const sourceTexts = attachedSources
        .filter((s) => s.kind === "text")
        .map((s) => `[Source: ${s.name}]\n${s.text}`)
        .join("\n\n");

      const parts = [{
        text: `${instruction}\n\nNote Title: ${title}\nNote Content:\n${plainText || "(empty)"}${sourceTexts ? `\n\nAttached Sources:\n${sourceTexts}` : ""}`
      }];
      attachedSources.filter((s) => s.kind === "inline").forEach((s) => {
        parts.push({ inline_data: { mime_type: s.mime, data: s.data } });
      });
      const imgs = (note && Array.isArray(note.floatingImages)) ? note.floatingImages.slice(0, 2) : [];
      imgs.forEach((im) => {
        const m = String(im.src || "").match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      });

      const useWeb = Boolean(chkAiWeb && chkAiWeb.checked) && mode === "text";

      try {
        const reply = await callGeminiRaw(parts, useWeb);
        if (reply === null) return;
        if (mode === "quiz") {
          const clean = reply.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
          const parsed = JSON.parse(clean);
          if (Array.isArray(parsed)) {
            renderInteractiveQuiz(parsed);
            return;
          }
        } else if (mode === "mindmap") {
          const clean = reply.replace(/^```(?:svg|xml)?\s*/i, "").replace(/```$/i, "").trim();
          const mSvg = clean.match(/<svg[\s\S]*<\/svg>/i);
          if (mSvg) {
            const svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(mSvg[0]);
            appendImageElement(svgUrl);
            aiResult.textContent = tr("✓ تم رسم المايند ماب وإضافتها على الصفحة — اسحبها وكبّرها براحتك!", "✓ Mind Map added to your page — drag & resize freely!");
            return;
          }
        } else if (mode === "write-topic") {
          const clean = reply.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
          const parsed = JSON.parse(clean);
          if (parsed && parsed.html && editor) {
            if (parsed.title && titleIn) titleIn.value = parsed.title;
            editor.innerHTML = (editor.innerHTML && editor.innerText.trim() ? editor.innerHTML + "<hr>" : "") + parsed.html;
            if (parsed.svgDiagram && parsed.svgDiagram.includes("<svg")) {
              const svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(parsed.svgDiagram);
              appendImageElement(svgUrl);
            }
            scheduleSave();
            aiResult.textContent = tr("✓ تم كتابة الشرح وإضافة الرسمة التوضيحية في الصفحة!", "✓ Study lesson & visual diagram added to your page!");
            return;
          }
        }
        aiResult.textContent = reply || tr("لم يتم استلام رد.", "No response returned.");
      } catch (err) {
        aiResult.textContent = `${tr("تعذر الاتصال بـ Gemini:", "Gemini error:")} ${err.message || err}`;
      }
    }

    document.querySelectorAll("[data-ai-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.aiAction;
        if (act === "write-topic") {
          const topic = (inputAiPrompt && inputAiPrompt.value.trim()) || (titleIn && titleIn.value.trim()) || "";
          if (!topic && attachedSources.length === 0) {
            if (inputAiPrompt) inputAiPrompt.focus();
            if (aiOutput && aiResult) {
              aiOutput.classList.remove("hidden");
              aiResult.textContent = tr("اكتب اسم الموضوع أو ارفع ملف PDF أولاً.", "Type a topic or upload a PDF/file first.");
            }
            return;
          }
          askGemini(
            `Create a well-structured study note about: "${topic || "the attached sources"}". Respond ONLY with valid JSON: {"title":"short title","html":"<h3>...</h3><ul><li><b>...</b>...</li></ul>","svgDiagram":"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 220'>clean educational concept diagram with dark background #131c18, rounded boxes, arrows and readable labels</svg>"}`,
            "write-topic"
          );
        } else if (act === "mindmap") {
          const topic = (inputAiPrompt && inputAiPrompt.value.trim()) || (titleIn && titleIn.value.trim()) || "Study Mind Map";
          askGemini(
            `Create a clear, colorful Mind Map SVG for "${topic}" based on the note content and any attached sources. Return ONLY raw <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">...</svg> with dark background #131c18, a central rounded node, 4-6 colored branch nodes with connecting lines, and short readable labels.`,
            "mindmap"
          );
        } else if (act === "summarize") {
          askGemini(tr("لخّص هذه المذكرة والمصادر المرفقة في نقاط واضحة ومرتبة:", "Summarize this study note and attached sources clearly in bullet points:"));
        } else if (act === "explain") {
          askGemini(tr("اشرح محتوى هذه المذكرة والمصادر والصور بأسلوب مبسط وواضح للطالب:", "Explain this study note, sources, and images simply and clearly:"));
        } else if (act === "quiz") {
          askGemini(
            `Create 4 multiple-choice questions based on this note and any attached sources. Respond ONLY with valid JSON array: [{"q":"question","options":["A","B","C","D"],"answerIndex":0,"explanation":"short why"}]`,
            "quiz"
          );
        }
      });
    });

    if (aiForm && inputAiPrompt) {
      aiForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = inputAiPrompt.value.trim();
        if (!q) return;
        askGemini(q);
      });
    }

    if (btnAiInsert && aiResult && editor) {
      btnAiInsert.addEventListener("click", () => {
        const txt = aiResult.textContent.trim();
        if (!txt) return;
        const p = document.createElement("p");
        p.textContent = txt;
        editor.appendChild(p);
        scheduleSave();
      });
    }
  }

  window.SAKINA_NOTES = {
    init: initNotes,
    refreshLang,
    flush: flushPendingSave
  };
})();
