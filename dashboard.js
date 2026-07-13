let bbState = { stacks: [], links: [] };
let view = { mode: "all", stackId: null }; // mode: 'all' | 'stack'

const els = {
  grid: document.getElementById("grid"),
  empty: document.getElementById("emptyState"),
  search: document.getElementById("search"),
  headerTitle: document.getElementById("headerTitle"),
  stackNav: document.getElementById("stackNav"),
  navAll: document.getElementById("navAll"),
  captureBtn: document.getElementById("captureBtn"),
  importAllBtn: document.getElementById("importAllBtn"),
  importTextBtn: document.getElementById("importTextBtn"),
  importOverlay: document.getElementById("importOverlay"),
  importText: document.getElementById("importText"),
  importStackName: document.getElementById("importStackName"),
  importCancel: document.getElementById("importCancel"),
  importConfirm: document.getElementById("importConfirm"),
  shareOverlay: document.getElementById("shareOverlay"),
  shareTitle: document.getElementById("shareTitle"),
  shareBody: document.getElementById("shareBody"),
  shareClose: document.getElementById("shareClose"),
};

// --- static icon labels ---
document.querySelector(".brand .bb-icon").innerHTML = BB_ICON.layers;
document.querySelector(".search-icon").innerHTML = BB_ICON.search;
els.navAll.innerHTML = `${bbIcon("link")}<span>All Links</span>`;
els.captureBtn.innerHTML = `${bbIcon("layers")}<span>Capture open tabs</span>`;
els.importAllBtn.innerHTML = `${bbIcon("import")}<span>Import all bookmarks</span>`;
els.importTextBtn.innerHTML = `${bbIcon("note")}<span>Paste / import JSON</span>`;
document.querySelector('#importOverlay h3 .bb-icon').innerHTML = BB_ICON.import;

// --- data load ---
function refresh(cb) {
  bbLoadState((state) => {
    bbState = state;
    render();
    if (cb) cb();
  });
}

// --- sidebar ---
function renderSidebar() {
  els.navAll.className = "nav-item" + (view.mode === "all" ? " active" : "");
  els.stackNav.innerHTML = "";

  bbState.stacks.forEach((stack) => {
    const row = document.createElement("div");
    row.className = "stack-nav-item" + (view.mode === "stack" && view.stackId === stack.id ? " active" : "");
    row.innerHTML = `
      <div class="left">${bbIcon("stack")}<span class="name">${escapeHtml(stack.name)}</span></div>
      <span class="count">${stack.items.length}</span>`;
    row.addEventListener("click", () => {
      view = { mode: "stack", stackId: stack.id };
      els.search.value = "";
      render();
    });
    els.stackNav.appendChild(row);
  });
}

els.navAll.addEventListener("click", () => {
  view = { mode: "all", stackId: null };
  els.search.value = "";
  render();
});

// --- main render ---
function render() {
  renderSidebar();
  const query = els.search.value.trim().toLowerCase();
  els.grid.innerHTML = "";

  let cards = [];

  if (query) {
    els.headerTitle.textContent = "Search results";
    bbState.stacks.forEach((stack) => {
      if (stack.name.toLowerCase().includes(query)) cards.push(stackCard(stack));
      stack.items.forEach((item) => {
        if (matches(item, query)) cards.push(itemCard(item, stack));
      });
    });
    bbState.links.forEach((link) => {
      if (matches(link, query)) cards.push(itemCard(link, null));
    });
  } else if (view.mode === "stack") {
    const stack = bbState.stacks.find((s) => s.id === view.stackId);
    if (stack) {
      els.headerTitle.textContent = stack.name;
      stack.items.forEach((item) => cards.push(itemCard(item, stack)));
    }
  } else {
    els.headerTitle.textContent = "All Links";
    bbState.stacks.forEach((stack) => cards.push(stackCard(stack)));
    bbState.links.forEach((link) => cards.push(itemCard(link, null)));
  }

  els.empty.hidden = cards.length > 0;
  cards.forEach((c) => els.grid.appendChild(c));
}

function matches(item, query) {
  return (
    item.title.toLowerCase().includes(query) ||
    item.url.toLowerCase().includes(query) ||
    (item.note || "").toLowerCase().includes(query)
  );
}

// --- card builders ---
function stackCard(stack) {
  const card = document.createElement("div");
  card.className = "card stack-card";
  card.innerHTML = `
    <div class="card-top">
      <div class="stack-glyph">${BB_ICON.stack}</div>
      <div class="titles">
        <div class="title">${escapeHtml(stack.name)}</div>
        <div class="url">${stack.items.length} link${stack.items.length === 1 ? "" : "s"}</div>
      </div>
    </div>
    <div class="card-actions">
      <button class="bb-btn icon-only sm-rename" title="Rename Stack">${BB_ICON.edit}</button>
      <button class="bb-btn icon-only sm-share" title="Share this Stack">${BB_ICON.stack}</button>
      <button class="bb-btn icon-only sm-delete" title="Delete Stack">${BB_ICON.trash}</button>
    </div>`;

  const titleEl = card.querySelector(".title");

  card.querySelector(".card-top").addEventListener("click", () => {
    if (titleEl.isContentEditable) return; // don't navigate away mid-rename
    view = { mode: "stack", stackId: stack.id };
    render();
  });

  card.querySelector(".sm-rename").addEventListener("click", (e) => {
    e.stopPropagation();
    titleEl.contentEditable = "true";
    titleEl.focus();
    const range = document.createRange();
    range.selectNodeContents(titleEl);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function finish() {
      titleEl.contentEditable = "false";
      titleEl.removeEventListener("blur", finish);
      titleEl.removeEventListener("keydown", onKey);
      stack.name = titleEl.textContent.trim() || stack.name;
      bbSaveState(bbState, () => render());
    }
    function onKey(ev) {
      if (ev.key === "Enter") { ev.preventDefault(); titleEl.blur(); }
      if (ev.key === "Escape") { titleEl.textContent = stack.name; titleEl.blur(); }
    }
    titleEl.addEventListener("blur", finish);
    titleEl.addEventListener("keydown", onKey);
  });

  card.querySelector(".sm-share").addEventListener("click", (e) => {
    e.stopPropagation();
    openShareStub("stack", stack.name);
  });
  card.querySelector(".sm-delete").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!confirm(`Delete Stack "${stack.name}"? This can't be undone.`)) return;
    bbState.stacks = bbState.stacks.filter((s) => s.id !== stack.id);
    bbSaveState(bbState, () => render());
  });
  return card;
}

function itemCard(item, parentStack) {
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
    <div class="card-top">
      <img class="fav" src="${item.favicon}" alt="" />
      <div class="titles">
        <div class="title"><a href="${item.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a></div>
        <div class="url">${parentStack ? "in " + escapeHtml(parentStack.name) + " · " : ""}${escapeHtml(item.url)}</div>
      </div>
    </div>
    <textarea class="card-note" placeholder="Add a note...">${escapeHtml(item.note || "")}</textarea>
    <div class="card-actions">
      <button class="bb-btn icon-only sm-share" title="Share this link">${BB_ICON.link}</button>
      <button class="bb-btn icon-only sm-delete" title="Delete">${BB_ICON.trash}</button>
    </div>`;

  card.querySelector(".card-note").addEventListener("change", (e) => {
    item.note = e.target.value;
    bbSaveState(bbState);
  });
  card.querySelector(".sm-share").addEventListener("click", () => openShareStub("link", item.title));
  card.querySelector(".sm-delete").addEventListener("click", () => {
    if (parentStack) {
      parentStack.items = parentStack.items.filter((i) => i.id !== item.id);
    } else {
      bbState.links = bbState.links.filter((l) => l.id !== item.id);
    }
    bbSaveState(bbState, () => render());
  });

  return card;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

// --- capture / import all ---
els.captureBtn.addEventListener("click", () => {
  bbCaptureTabsAsStack(null, () => refresh());
});

els.importAllBtn.addEventListener("click", () => {
  if (!confirm("Import every Chrome bookmark folder as a Stack? This adds to what you already have here, it won't touch your real Chrome bookmarks.")) return;
  bbImportAllBookmarks(() => refresh());
});

// --- import modal ---
els.importTextBtn.addEventListener("click", () => (els.importOverlay.hidden = false));
els.importCancel.addEventListener("click", () => (els.importOverlay.hidden = true));

els.importConfirm.addEventListener("click", () => {
  const items = bbParseImportText(els.importText.value);
  if (!items.length) {
    alert("Couldn't find any links in that text. Check the format and try again.");
    return;
  }
  const name = els.importStackName.value.trim() || `Imported ${new Date().toLocaleDateString()}`;
  bbState.stacks.unshift({ id: bbUid(), name, createdAt: Date.now(), items });
  bbSaveState(bbState, () => {
    els.importOverlay.hidden = true;
    els.importText.value = "";
    els.importStackName.value = "";
    render();
  });
});

// --- share stub ---
function openShareStub(kind, name) {
  document.querySelector('#shareOverlay h3 .bb-icon').innerHTML = kind === "stack" ? BB_ICON.stack : BB_ICON.link;
  els.shareTitle.textContent = kind === "stack" ? `Share Stack "${name}"` : `Share "${name}"`;
  els.shareBody.innerHTML = `${bbIcon("lock", "sm")} Real sharing between people is next — it needs a tiny bit of backend so a code or QR can actually point to something. Once that's wired up, this button will hand the other person a code (and a QR) that pulls this ${kind === "stack" ? "Stack" : "link"} straight into their extension.`;
  els.shareOverlay.hidden = false;
}
els.shareClose.addEventListener("click", () => (els.shareOverlay.hidden = true));

// --- search ---
els.search.addEventListener("input", render);

// --- deep links from popup: ?action=import / ?stack=ID ---
const params = new URLSearchParams(location.search);
if (params.get("action") === "import") els.importOverlay.hidden = false;
if (params.get("stack")) view = { mode: "stack", stackId: params.get("stack") };

refresh();
