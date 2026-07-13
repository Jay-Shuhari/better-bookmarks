const searchEl = document.getElementById("search");
const resultsEl = document.getElementById("results");
const emptyStateEl = document.getElementById("emptyState");
const captureBtn = document.getElementById("captureBtn");
const importBtn = document.getElementById("importBtn");
const expandBtn = document.getElementById("expandBtn");

let bbState = { stacks: [], links: [] };

// --- icon labels ---
document.querySelector(".search-icon").innerHTML = BB_ICON.search;
expandBtn.innerHTML = BB_ICON.expand;
captureBtn.innerHTML = `${bbIcon("layers")}<span>Capture open tabs</span>`;
importBtn.innerHTML = `${bbIcon("import")}<span>Import</span>`;

function openDashboard(extra = "") {
  chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html" + extra) });
  window.close();
}

expandBtn.addEventListener("click", () => openDashboard());
importBtn.addEventListener("click", () => openDashboard("?action=import"));

// --- capture flow: instant, auto-named. Rename later from the dashboard. ---
captureBtn.addEventListener("click", () => {
  captureBtn.disabled = true;
  const original = captureBtn.innerHTML;
  captureBtn.innerHTML = `${bbIcon("check")}<span>Captured</span>`;

  bbCaptureTabsAsStack(null, (state) => {
    bbState = state;
    render();
    setTimeout(() => {
      captureBtn.disabled = false;
      captureBtn.innerHTML = original;
    }, 900);
  });
});

// --- search + render ---
function render() {
  const query = searchEl.value.trim().toLowerCase();
  resultsEl.innerHTML = "";

  let rows = [];

  bbState.stacks.forEach((stack) => {
    if (!query || stack.name.toLowerCase().includes(query)) {
      rows.push({ type: "stack", stack });
    }
    stack.items.forEach((item) => {
      if (query && matches(item, query)) {
        rows.push({ type: "item", item, stackName: stack.name });
      }
    });
  });

  bbState.links.forEach((link) => {
    if (!query || matches(link, query)) {
      rows.push({ type: "item", item: link, stackName: null });
    }
  });

  emptyStateEl.hidden = rows.length > 0;
  rows.slice(0, 40).forEach((row) => resultsEl.appendChild(renderRow(row)));
}

function matches(item, query) {
  return (
    item.title.toLowerCase().includes(query) ||
    item.url.toLowerCase().includes(query) ||
    (item.note || "").toLowerCase().includes(query)
  );
}

function renderRow(row) {
  if (row.type === "stack") {
    const el = document.createElement("div");
    el.className = "row";
    el.innerHTML = `
      <div class="stack-glyph">${BB_ICON.stack}</div>
      <div class="meta">
        <div class="title">${escapeHtml(row.stack.name)}</div>
        <div class="sub">${row.stack.items.length} link${row.stack.items.length === 1 ? "" : "s"}</div>
      </div>`;
    el.addEventListener("click", () => openDashboard(`?stack=${row.stack.id}`));
    return el;
  }

  const a = document.createElement("a");
  a.className = "row";
  a.href = row.item.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.innerHTML = `
    <img class="fav" src="${row.item.favicon}" alt="" />
    <div class="meta">
      <div class="title">${escapeHtml(row.item.title)}</div>
      <div class="sub">${row.stackName ? "in " + escapeHtml(row.stackName) + " · " : ""}${escapeHtml(row.item.url)}</div>
    </div>`;
  return a;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

searchEl.addEventListener("input", render);

bbLoadState((state) => {
  bbState = state;
  render();
});
