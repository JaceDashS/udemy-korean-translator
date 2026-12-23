/* The dictionary lives in this service worker. It downloads the public dictionary and keeps local edits. */
importScripts("sync-core.js", "dictionary-terms.js", "dictionary.js", "sharing.js");
const Sync = globalThis.DictionarySync;
const API = "https://api.jace-s.com/udemy-translator";
const ALARM = "dictionary-check";
const DAY = 24 * 60 * 60 * 1000;
// Automatic checks wait this long after a failure, so page loads cannot turn into a request loop.
const RETRY_AFTER = 60 * 60 * 1000;
const Bundled = globalThis.__udemyQuizTranslatorDictionary;
const bundled = Bundled.normalizeRows(Bundled.bundledRows()).map(row => Sync.normalizeTerm(row));
let state;
let stateQueue = Promise.resolve();
let checking;

const boot = (async () => {
  await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  await chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  const saved = (await chrome.storage.local.get("dictionaryState")).dictionaryState;
  const loaded = Sync.load(saved);
  if (saved?.schema === 1) {
    await chrome.storage.local.set({ dictionaryState: loaded });
    // Left over from versions with sign-in and upload.
    await chrome.storage.session.remove(["translatorAuth", "translatorConnection"]);
    await chrome.action.setBadgeText({ text: "" });
  }
  state = loaded;
})();
boot.catch(error => console.error("[Korean Translator] The saved dictionary was left untouched.", error));

function mutate(change) {
  const run = stateQueue.then(async () => {
    await boot;
    const next = Sync.clone(state);
    const result = change(next);
    const changed = JSON.stringify(Sync.effective(state, bundled)) !== JSON.stringify(Sync.effective(next, bundled));
    await chrome.storage.local.set({ dictionaryState: next });
    state = next;
    if (changed) void notifyTabs().catch(() => {});
    return result;
  });
  stateQueue = run.catch(() => {});
  return run;
}

async function notifyTabs() {
  const tabs = await chrome.tabs.query({ url: ["https://www.udemy.com/*", "https://udemy.com/*"] });
  await Promise.allSettled(tabs.map(tab => chrome.tabs.sendMessage(tab.id, { target: "dictionary-updated" })));
}

async function readState() {
  await boot;
  await stateQueue;
  return state;
}

async function request(path, options, read) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    return await read(await fetch(API + path, { ...options, credentials: "omit", cache: "no-store", signal: controller.signal }));
  } finally { clearTimeout(timer); }
}

const sharing = globalThis.DictionarySharing.create({
  async dictionary() {
    const current = await readState();
    return { edits: current.edits, shared: Sync.publicTerms(current, bundled) };
  },
  async post(path, body) {
    try {
      return await request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
        async response => ({ status: response.status, data: await response.json().catch(() => null),
          retryAfter: Number(response.headers.get("Retry-After")) }));
    } catch { return { status: 0 }; }
  }
});

async function fetchDictionary() {
  const current = await readState();
  const etag = current.initialized ? current.etag : null;
  // With cache "no-store" Chrome sends "Cache-Control: no-cache", which makes the server skip the
  // ETag comparison and answer 200. max-age=0 still revalidates and allows 304.
  const headers = etag ? { "If-None-Match": etag, "Cache-Control": "max-age=0" } : {};
  return request("/dictionary", { headers }, async response => {
    if (response.status === 304 && etag) {
      await mutate(next => { next.checkedAt = new Date().toISOString(); });
      return { status: "current" };
    }
    if (response.status !== 200) throw new Error(`HTTP_${response.status}`);
    const snapshot = await response.json();
    const counts = await mutate(next => Sync.download(next, snapshot, response.headers.get("ETag"), bundled));
    const updated = counts.added || counts.changed || counts.removed;
    return updated ? { status: "updated", ...counts } : { status: "current" };
  });
}

// One request at a time: callers that arrive during a check share its result.
function check() {
  checking ||= (async () => {
    try {
      const result = await fetchDictionary();
      await chrome.storage.local.remove("checkFailedAt");
      return result;
    } catch (error) {
      console.warn("[Korean Translator] Dictionary check failed.", error.message);
      await chrome.storage.local.set({ checkFailedAt: Date.now() });
      return { status: "failed" };
    } finally { checking = null; }
  })();
  return checking;
}

// The daily check, decided from persisted times because the worker restarts often.
async function checkIfDue() {
  const { checkedAt } = await readState();
  const age = Date.now() - Date.parse(checkedAt || 0);
  if (age >= 0 && age < DAY) return;
  const { checkFailedAt } = await chrome.storage.local.get("checkFailedAt");
  const wait = Date.now() - checkFailedAt;
  if (wait >= 0 && wait < RETRY_AFTER) return;
  await check();
}

async function view() {
  const current = await readState();
  const { checkFailedAt } = await chrome.storage.local.get("checkFailedAt");
  const shared = Sync.publicTerms(current, bundled);
  return {
    initialized: current.initialized,
    revision: current.revision,
    checkedAt: current.checkedAt,
    checkFailed: checkFailedAt !== undefined,
    terms: Sync.effective(current, bundled),
    omitted: Sync.omitted(current, bundled),
    mine: current.edits.map(({ word, value }) => ({ word, value, shared: shared.get(word) ?? null })),
    sharing: await sharing.choice()
  };
}

async function sendFeedback({ content, userPassword }) {
  await request("/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, userPassword }) }, async response => {
    if (response.ok) return;
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `HTTP_${response.status}`);
  });
  return {};
}

async function editorAction(message) {
  if (message.action === "feedback") return sendFeedback(message);
  if (message.action === "check") {
    if (message.reconnected === true) void sharing.flush();
    const result = await check();
    return { ...(await view()), check: result };
  }
  if (message.action === "edit" || message.action === "revert") {
    const word = await mutate(next => {
      if (message.action === "revert") Sync.revert(next, message.word);
      else Sync.edit(next, message.word, message.value, bundled);
      return String(message.word).trim();
    });
    // The edit is saved; a problem with sending must not turn it into a failure.
    await sharing.changed(word).catch(() => {});
  } else if (message.action === "sharing") await sharing.choose(message.choice);
  else if (message.action !== "view") throw new Error("UNKNOWN_ACTION");
  return view();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target !== "dictionary") return false;
  const editor = sender.id === chrome.runtime.id && sender.url?.startsWith(chrome.runtime.getURL("editor/"));
  const action = async () => {
    if (message.action === "read") {
      const current = await readState();
      // Answer from what is saved or bundled; the page never waits for the network.
      void (message.reconnected === true ? check() : checkIfDue()).catch(() => {});
      if (message.reconnected === true) void sharing.flush();
      return { terms: Sync.effective(current, bundled), revision: current.revision };
    }
    if (!editor) throw new Error("FORBIDDEN");
    return editorAction(message);
  };
  action().then(data => sendResponse({ ok: true, ...data }), error => sendResponse({ ok: false, error: error.message || "FAILED" }));
  return true;
});

chrome.alarms.clear("dictionary-upload");
void chrome.alarms.get(ALARM).then(alarm => {
  if (!alarm) chrome.alarms.create(ALARM, { periodInMinutes: 60 });
});

function start() {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  void check();
  void sharing.flush();
}
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === ALARM) void checkIfDue().catch(() => {});
  if (alarm.name === ALARM || alarm.name === sharing.ALARM) void sharing.flush();
});
globalThis.addEventListener("online", () => { void check(); void sharing.flush(); });
