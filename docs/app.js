(() => {
  const PAGE_SIZE = 80;
  const QUICK_CATEGORIES = [
    "1A HCS rules & Revised Pay rules",
    "HCS Rules, 2016",
    "7th CPC",
    "ACP",
    "Pension",
    "GFR",
    "Medical",
    "Online transfer policy instructions",
    "print pdf_AI cases"
  ];

  const state = {
    catalog: null,
    filtered: [],
    renderedCount: 0,
    query: "",
    kind: "all",
    folder: "",
    uniqueOnly: false,
    sort: "path",
    localAvailable: false,
    activeObjectUrl: null,
    abortController: null,
  };

  const els = {
    subtitle: document.getElementById("subtitle"),
    folderTree: document.getElementById("folderTree"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    sortSelect: document.getElementById("sortSelect"),
    typeChips: document.getElementById("typeChips"),
    uniqueToggle: document.getElementById("uniqueToggle"),
    uniqueLabel: document.getElementById("uniqueLabel"),
    breadcrumbs: document.getElementById("breadcrumbs"),
    resultCount: document.getElementById("resultCount"),
    quickFolders: document.getElementById("quickFolders"),
    docList: document.getElementById("docList"),
    loadMoreWrap: document.getElementById("loadMoreWrap"),
    loadMoreBtn: document.getElementById("loadMoreBtn"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    closeSidebarBtn: document.getElementById("closeSidebarBtn"),
    previewModal: document.getElementById("previewModal"),
    modalBadge: document.getElementById("modalBadge"),
    modalTitle: document.getElementById("modalTitle"),
    modalPath: document.getElementById("modalPath"),
    modalNewTab: document.getElementById("modalNewTab"),
    modalDownload: document.getElementById("modalDownload"),
    modalGithub: document.getElementById("modalGithub"),
    modalBody: document.getElementById("modalBody"),
    closeModalBtn: document.getElementById("closeModalBtn"),
  };

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(2)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  }

  function encodePath(path) {
    return path.split("/").map(encodeURIComponent).join("/");
  }

  function getRemoteRawUrl(item) {
    return `https://raw.githubusercontent.com/${state.catalog.repo}/${state.catalog.branch}/${encodePath(item.p)}`;
  }

  function getGithubBlobUrl(item) {
    return `https://github.com/${state.catalog.repo}/blob/${state.catalog.branch}/${encodePath(item.p)}`;
  }

  function getContentUrl(item) {
    if (state.localAvailable) {
      return `../${encodePath(item.p)}`;
    }
    return getRemoteRawUrl(item);
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function detectLocalRepoRoot() {
    if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      return false;
    }
    try {
      const first = state.catalog.items[0];
      if (!first) return false;
      const res = await fetch(`../${encodePath(first.p)}`, { method: "HEAD" });
      return res.ok;
    } catch {
      return false;
    }
  }

  function buildFolderTree() {
    const items = state.uniqueOnly
      ? state.catalog.items.filter((x) => !x.dup)
      : state.catalog.items;

    const topMap = new Map();
    const subMap = new Map();

    for (const item of items) {
      const top = item.t;
      topMap.set(top, (topMap.get(top) || 0) + 1);
      if (item.f && item.f.includes("/")) {
        const twoLevel = item.f.split("/").slice(0, 2).join("/");
        if (!subMap.has(top)) subMap.set(top, new Map());
        const m = subMap.get(top);
        m.set(twoLevel, (m.get(twoLevel) || 0) + 1);
      }
    }

    const frag = document.createDocumentFragment();
    const allBtn = createFolderButton("", "All Documents", items.length);
    frag.appendChild(allBtn);

    const sortedTop = [...topMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    for (const [top, count] of sortedTop) {
      const folderKey = top === "(Root)" ? "__ROOT__" : top;
      frag.appendChild(createFolderButton(folderKey, top, count));

      const subs = subMap.get(top);
      if (subs && subs.size > 0 && (state.folder === folderKey || state.folder.startsWith(`${folderKey}/`))) {
        const subWrap = document.createElement("div");
        subWrap.className = "subfolder-list";
        const sortedSubs = [...subs.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        for (const [subKey, subCount] of sortedSubs) {
          const label = subKey.slice(top.length + 1);
          subWrap.appendChild(createFolderButton(subKey, label, subCount));
        }
        frag.appendChild(subWrap);
      }
    }

    els.folderTree.innerHTML = "";
    els.folderTree.appendChild(frag);
  }

  function createFolderButton(key, label, count) {
    const btn = document.createElement("button");
    btn.className = `folder-node${state.folder === key ? " active" : ""}`;
    btn.title = label;
    btn.innerHTML = `<span class="folder-name">${escapeHtml(label)}</span><span class="folder-count">${count}</span>`;
    btn.addEventListener("click", () => {
      state.folder = key;
      closeMobileSidebar();
      applyFilters();
      buildFolderTree();
    });
    return btn;
  }

  function renderQuickFolders() {
    const existingTop = new Set(state.catalog.items.map((x) => x.t));
    const available = QUICK_CATEGORIES.filter((c) => existingTop.has(c));
    els.quickFolders.innerHTML = available
      .map((cat) => `<button class="quick-pill" data-folder="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
      .join("");
    els.quickFolders.querySelectorAll(".quick-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.folder = btn.dataset.folder;
        applyFilters();
        buildFolderTree();
      });
    });
  }

  function renderBreadcrumbs() {
    const parts = [];
    parts.push(`<button class="crumb-btn" data-folder="">All</button>`);
    if (state.folder === "__ROOT__") {
      parts.push(`<span>/</span><span>(Root Files)</span>`);
    } else if (state.folder) {
      const segs = state.folder.split("/");
      let acc = "";
      for (const s of segs) {
        acc = acc ? `${acc}/${s}` : s;
        parts.push(`<span>/</span><button class="crumb-btn" data-folder="${escapeHtml(acc)}">${escapeHtml(s)}</button>`);
      }
    }
    els.breadcrumbs.innerHTML = parts.join(" ");
    els.breadcrumbs.querySelectorAll(".crumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.folder = btn.dataset.folder;
        applyFilters();
        buildFolderTree();
      });
    });
  }

  function applyFilters() {
    const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = state.catalog.items.filter((item) => {
      if (state.uniqueOnly && item.dup) return false;
      if (state.kind !== "all" && item.k !== state.kind) return false;
      if (state.folder === "__ROOT__") {
        if (item.f !== "") return false;
      } else if (state.folder) {
        if (item.f !== state.folder && !item.f.startsWith(`${state.folder}/`)) return false;
      }
      if (terms.length > 0) {
        const hay = `${item.n} ${item.f}`.toLowerCase();
        for (const t of terms) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });

    if (state.sort === "name") {
      list.sort((a, b) => a.n.localeCompare(b.n));
    } else if (state.sort === "size-desc") {
      list.sort((a, b) => b.s - a.s || a.n.localeCompare(b.n));
    } else if (state.sort === "size-asc") {
      list.sort((a, b) => a.s - b.s || a.n.localeCompare(b.n));
    } else {
      list.sort((a, b) => a.f.localeCompare(b.f) || a.n.localeCompare(b.n));
    }

    state.filtered = list;
    state.renderedCount = 0;
    els.docList.innerHTML = "";
    renderBreadcrumbs();
    const totalMb = (list.reduce((acc, x) => acc + x.s, 0) / 1024 / 1024).toFixed(1);
    els.resultCount.textContent = `${list.length.toLocaleString()} document${list.length === 1 ? "" : "s"} (${totalMb} MB)`;
    renderNextPage();
  }

  function badgeClass(kind) {
    return `badge-${kind || "other"}`;
  }

  function renderNextPage() {
    if (state.filtered.length === 0) {
      els.docList.innerHTML = `<div class="empty-state">No matching documents found. Try clearing filters or searching another keyword.</div>`;
      els.loadMoreWrap.classList.add("hidden");
      return;
    }

    const slice = state.filtered.slice(state.renderedCount, state.renderedCount + PAGE_SIZE);
    const frag = document.createDocumentFragment();

    for (const item of slice) {
      const card = document.createElement("article");
      card.className = "doc-card";

      const folderDisplay = item.f || "(Root folder)";
      const url = getContentUrl(item);
      const ghUrl = getGithubBlobUrl(item);

      card.innerHTML = `
        <div class="doc-main">
          <span class="type-badge ${badgeClass(item.k)}">${escapeHtml(item.e)}</span>
          <div class="doc-info">
            <h3 class="doc-title">${escapeHtml(item.n)}</h3>
            <div class="doc-meta">
              <span>${escapeHtml(folderDisplay)}</span>
              <span>&bull;</span>
              <span>${formatBytes(item.s)}</span>
              ${item.dup ? `<span class="dup-tag">Duplicate copy</span>` : ""}
            </div>
          </div>
        </div>
        <div class="doc-actions">
          <button class="btn btn-primary preview-btn">Preview</button>
          <a class="btn btn-secondary" href="${url}" download="${escapeHtml(item.n)}">Download</a>
          <a class="btn btn-secondary" href="${ghUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      `;

      card.querySelector(".preview-btn").addEventListener("click", () => openPreview(item));
      frag.appendChild(card);
    }

    els.docList.appendChild(frag);
    state.renderedCount += slice.length;
    if (state.renderedCount < state.filtered.length) {
      els.loadMoreWrap.classList.remove("hidden");
      els.loadMoreBtn.textContent = `Load more (${state.filtered.length - state.renderedCount} remaining)`;
    } else {
      els.loadMoreWrap.classList.add("hidden");
    }
  }

  function cleanupPreview() {
    if (state.abortController) {
      state.abortController.abort();
      state.abortController = null;
    }
    if (state.activeObjectUrl) {
      URL.revokeObjectURL(state.activeObjectUrl);
      state.activeObjectUrl = null;
    }
    els.modalBody.innerHTML = "";
    els.modalNewTab.textContent = "Open in Tab";
    els.modalNewTab.classList.add("hidden");
    els.modalNewTab.removeAttribute("href");
  }

  function closeModal() {
    cleanupPreview();
    els.previewModal.classList.add("hidden");
  }

  async function fetchWithProgress(url, mimeType, expectedBytes, signal) {
    els.modalBody.innerHTML = `
      <div class="preview-status">
        <div>Loading document for preview…</div>
        <div class="progress-track"><div id="progFill" class="progress-fill"></div></div>
        <div id="progText">0 MB / ${formatBytes(expectedBytes)}</div>
      </div>
    `;
    const progFill = document.getElementById("progFill");
    const progText = document.getElementById("progText");

    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const total = Number(res.headers.get("content-length")) || expectedBytes;
    if (!res.body) {
      const buf = await res.arrayBuffer();
      return new Blob([buf], { type: mimeType });
    }

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      const pct = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 50;
      if (progFill) progFill.style.width = `${pct}%`;
      if (progText) progText.textContent = `${formatBytes(received)} / ${formatBytes(total)} (${pct}%)`;
    }
    return new Blob(chunks, { type: mimeType });
  }

  async function openPreview(item) {
    cleanupPreview();
    const contentUrl = getContentUrl(item);
    const remoteRawUrl = getRemoteRawUrl(item);
    const ghUrl = getGithubBlobUrl(item);

    els.modalBadge.className = `type-badge ${badgeClass(item.k)}`;
    els.modalBadge.textContent = item.e;
    els.modalTitle.textContent = item.n;
    els.modalPath.textContent = `${item.p} (${formatBytes(item.s)})`;
    els.modalDownload.href = contentUrl;
    els.modalDownload.setAttribute("download", item.n);
    els.modalGithub.href = ghUrl;
    els.previewModal.classList.remove("hidden");

    if (item.k === "image") {
      const img = document.createElement("img");
      img.src = contentUrl;
      img.alt = item.n;
      els.modalBody.appendChild(img);
      els.modalNewTab.href = contentUrl;
      els.modalNewTab.classList.remove("hidden");
      return;
    }

    if (item.k === "office") {
      const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(remoteRawUrl)}`;
      const gviewUrl = `https://docs.google.com/gview?url=${encodeURIComponent(remoteRawUrl)}&embedded=true`;
      const iframe = document.createElement("iframe");
      iframe.src = viewerUrl;
      els.modalBody.appendChild(iframe);
      els.modalNewTab.href = gviewUrl;
      els.modalNewTab.textContent = "Google Viewer";
      els.modalNewTab.classList.remove("hidden");
      return;
    }

    const mimeMap = {
      pdf: "application/pdf",
      html: "text/html; charset=utf-8",
    };
    const mime = mimeMap[item.k];

    if (!mime) {
      els.modalBody.innerHTML = `
        <div class="preview-status">
          <p>Inline preview is not available for <strong>.${escapeHtml(item.e)}</strong> files.</p>
          <p>Use <strong>Download</strong> or <strong>GitHub</strong> above to open this file.</p>
        </div>
      `;
      return;
    }

    state.abortController = new AbortController();
    try {
      const blob = await fetchWithProgress(contentUrl, mime, item.s, state.abortController.signal);
      const blobUrl = URL.createObjectURL(blob);
      state.activeObjectUrl = blobUrl;

      const iframe = document.createElement("iframe");
      if (item.k === "html") {
        iframe.setAttribute("sandbox", "");
      }
      iframe.src = blobUrl;
      els.modalBody.innerHTML = "";
      els.modalBody.appendChild(iframe);
      els.modalNewTab.href = blobUrl;
      els.modalNewTab.textContent = "Open in Tab";
      els.modalNewTab.classList.remove("hidden");
    } catch (err) {
      if (err.name === "AbortError") return;
      els.modalBody.innerHTML = `
        <div class="preview-status">
          <p>Could not load preview (${escapeHtml(err.message)}).</p>
          <p>You can still use <strong>Download</strong> or <strong>GitHub</strong> above.</p>
        </div>
      `;
    }
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.classList.add("hidden");
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      els.clearSearchBtn.classList.toggle("hidden", !state.query);
      applyFilters();
    });

    els.clearSearchBtn.addEventListener("click", () => {
      els.searchInput.value = "";
      state.query = "";
      els.clearSearchBtn.classList.add("hidden");
      applyFilters();
      els.searchInput.focus();
    });

    els.sortSelect.addEventListener("change", () => {
      state.sort = els.sortSelect.value;
      applyFilters();
    });

    els.typeChips.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        els.typeChips.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.kind = chip.dataset.kind;
        applyFilters();
      });
    });

    els.uniqueToggle.addEventListener("change", () => {
      state.uniqueOnly = els.uniqueToggle.checked;
      buildFolderTree();
      applyFilters();
    });

    els.loadMoreBtn.addEventListener("click", renderNextPage);
    els.closeModalBtn.addEventListener("click", closeModal);
    els.previewModal.addEventListener("click", (e) => {
      if (e.target === els.previewModal) closeModal();
    });

    els.mobileMenuBtn.addEventListener("click", () => {
      els.sidebar.classList.add("open");
      els.sidebarBackdrop.classList.remove("hidden");
    });
    els.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.previewModal.classList.contains("hidden")) {
        closeModal();
      } else if (e.key === "/" && document.activeElement !== els.searchInput) {
        e.preventDefault();
        els.searchInput.focus();
      }
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch("./catalog.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.catalog = await res.json();
      state.localAvailable = await detectLocalRepoRoot();

      const totalMB = (state.catalog.totalBytes / 1024 / 1024).toFixed(1);
      const modeTag = state.localAvailable ? "Local mode" : "GitHub web mode";
      els.subtitle.textContent = `${state.catalog.totalFiles.toLocaleString()} documents (${state.catalog.uniqueFiles.toLocaleString()} unique) • ${totalMB} MB • ${modeTag}`;
      els.uniqueLabel.textContent = `Unique files only (${state.catalog.uniqueFiles.toLocaleString()})`;

      renderQuickFolders();
      buildFolderTree();
      applyFilters();
    } catch (err) {
      els.subtitle.textContent = "Failed to load catalog";
      els.docList.innerHTML = `<div class="empty-state">Error loading <code>catalog.json</code>: ${escapeHtml(err.message)}</div>`;
    }
  }

  init();
})();
