// Shared data layer. Loaded as a plain script (no modules) so both
// popup.js and dashboard.js can call these the same way.
//
// Data shape stored in chrome.storage.local:
// {
//   stacks: [ { id, name, createdAt, items: [ {id, url, title, note, favicon, addedAt} ] } ],
//   links:  [ { id, url, title, note, favicon, addedAt } ]   // standalone, not in any stack
// }

const BB_STORAGE_KEY = "bb_data_v2";

function bbEmptyState() {
  return { stacks: [], links: [] };
}

function bbLoadState(cb) {
  chrome.storage.local.get(BB_STORAGE_KEY, (res) => {
    cb(res[BB_STORAGE_KEY] || bbEmptyState());
  });
}

function bbSaveState(state, cb) {
  chrome.storage.local.set({ [BB_STORAGE_KEY]: state }, cb || (() => {}));
}

function bbUid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function bbFaviconFor(url) {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=32&domain=${domain}`;
  } catch {
    return "";
  }
}

function bbAutoStackName() {
  const d = new Date();
  const date = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `Tabs · ${date}, ${time}`;
}

function bbMakeItem(url, title, note = "") {
  return {
    id: bbUid(),
    url,
    title: title || url,
    note,
    favicon: bbFaviconFor(url),
    addedAt: Date.now(),
  };
}

// Import every open tab in the current window as a new Stack.
function bbCaptureTabsAsStack(stackName, cb) {
  chrome.tabs.query({ currentWindow: true }, (tabs) => {
    const items = tabs
      .filter((t) => t.url && !t.url.startsWith("chrome://"))
      .map((t) => bbMakeItem(t.url, t.title));

    bbLoadState((state) => {
      state.stacks.unshift({
        id: bbUid(),
        name: stackName || bbAutoStackName(),
        createdAt: Date.now(),
        items,
      });
      bbSaveState(state, () => cb && cb(state));
    });
  });
}

// Pull every existing Chrome bookmark folder in as its own Stack.
// Top-level container folders ("Bookmarks Bar", "Other Bookmarks") are
// skipped as stack names — we use the first real subfolder name instead.
function bbImportAllBookmarks(cb) {
  chrome.bookmarks.getTree((tree) => {
    const newStacks = [];

    // Flatten: one pass, bucketing bookmarks by their immediate folder name.
    const buckets = {};
    function collect(nodes, folderName) {
      for (const node of nodes) {
        if (node.url) {
          const key = folderName || "Imported Bookmarks";
          if (!buckets[key]) buckets[key] = [];
          buckets[key].push(bbMakeItem(node.url, node.title));
        } else if (node.children) {
          const nextName = node.title || folderName;
          collect(node.children, nextName);
        }
      }
    }
    collect(tree, null);

    Object.keys(buckets).forEach((name) => {
      newStacks.push({
        id: bbUid(),
        name,
        createdAt: Date.now(),
        items: buckets[name],
      });
    });

    bbLoadState((state) => {
      state.stacks = newStacks.concat(state.stacks);
      bbSaveState(state, () => cb && cb(state));
    });
  });
}

// Import from pasted JSON (array of {url, title, note}) or plain text
// (one URL per line). Returns items, doesn't touch storage itself.
function bbParseImportText(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // Try JSON first
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((row) => row && row.url)
        .map((row) => bbMakeItem(row.url, row.title, row.note || ""));
    }
  } catch {
    // not JSON, fall through to line-based parsing
  }

  // Plain text: one URL per line, optional "Title | note" after a comma
  return trimmed
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => /^https?:\/\//i.test(line))
    .map((line) => bbMakeItem(line, line));
}
