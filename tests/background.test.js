// Runs the real background.js (and the files it imports) with a fake chrome and fetch.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const ID = "extension-id";
const EDITOR = { id: ID, url: `chrome-extension://${ID}/editor/index.html` };
const PAGE = { id: ID, url: "https://www.udemy.com/course/x/", tab: { id: 1 } };
const HOUR = 60 * 60 * 1000;
const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

const snapshot = (revision, values) => ({ version: 2, revision,
  items: Object.entries(values).map(([word, meaning]) => ({ word, revision, value: meaning === null ? null : meaning ? { word, meaning } : { word } })) });
const ok = (body, etag) => () => new Response(JSON.stringify(body), { status: 200, headers: etag ? { ETag: etag } : {} });
const notModified = () => new Response(null, { status: 304 });
const offline = () => { throw new TypeError("offline"); };

function profile(local = {}) {
  return { local: copy(local), session: {}, alarms: new Map() };
}

// Each call is one service worker start over the same stored profile.
function worker(store, respond = offline) {
  const listeners = {};
  const calls = [];
  const sent = [];
  const cleared = [];
  const event = name => ({ addListener: listener => { listeners[name] = listener; } });
  const area = data => ({
    setAccessLevel: async () => {},
    get: async key => key in data ? { [key]: copy(data[key]) } : {},
    set: async values => { Object.assign(data, copy(values)); },
    remove: async keys => { for (const key of [keys].flat()) delete data[key]; }
  });
  const chrome = {
    storage: { local: area(store.local), session: area(store.session) },
    runtime: { id: ID, getURL: file => `chrome-extension://${ID}/${file}`, onMessage: event("message"), onInstalled: event("installed"), onStartup: event("startup") },
    alarms: { get: async name => store.alarms.get(name), create: (name, info) => store.alarms.set(name, info),
      clear: async name => { cleared.push(name); store.alarms.delete(name); }, onAlarm: event("alarm") },
    action: { setBadgeText: async ({ text }) => { store.badge = text; } },
    sidePanel: { setPanelBehavior: () => {} },
    tabs: { query: async () => [{ id: 1 }], sendMessage: async (id, message) => { sent.push(message); } }
  };
  const context = vm.createContext({ chrome, console: { warn: () => {}, error: () => {} }, setTimeout, clearTimeout, AbortController,
    addEventListener: (name, listener) => { listeners[name] = listener; },
    fetch: async (url, options) => { calls.push({ url, ...options }); return worker.respond(url, options); } });
  context.importScripts = (...files) => {
    for (const file of files) vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), context, { filename: file });
  };
  worker.respond = respond;
  context.importScripts("background.js");
  const send = (action, data = {}, sender = EDITOR) => new Promise(resolve =>
    listeners.message({ target: "dictionary", action, ...data }, sender, value => resolve(copy(value))));
  return { send, listeners, calls, sent, cleared, respond: next => { worker.respond = next; } };
}

const meaning = (answer, word = "course") => answer.terms.find(row => row.word === word)?.meaning;
const saved = store => store.local.dictionaryState;
const publicV1 = ok(snapshot(1, { course: "강의", token: "" }), 'W/"v1"');

async function downloaded(store = profile()) {
  const run = worker(store, publicV1);
  await run.send("check");
  await settle();
  return { store, run };
}

test("first use offline works with the bundled words and keeps failures calm", async () => {
  const store = profile();
  const run = worker(store);
  const answer = await run.send("read", {}, PAGE);
  await settle();
  assert.equal(answer.ok, true);
  assert.ok(answer.terms.length > 1000);
  const view = await run.send("view");
  assert.equal(view.initialized, false);
  assert.equal(view.checkFailed, true);
});

test("200 saves items, revision and ETag together and reports counts", async () => {
  const store = profile();
  const run = worker(store, publicV1);
  const answer = await run.send("check");
  assert.equal(answer.check.status, "updated");
  assert.equal(saved(store).etag, 'W/"v1"');
  assert.equal(saved(store).revision, 1);
  const call = run.calls[0];
  assert.equal(call.headers["If-None-Match"], undefined);
  assert.equal(call.credentials, "omit");
  assert.equal(call.cache, "no-store");
  run.respond(ok(snapshot(2, { course: "강좌", token: null, agent: "" }), '"v2"'));
  const next = await run.send("check");
  assert.deepEqual(next.check, { status: "updated", added: 1, changed: 1, removed: 1 });
  assert.equal(run.calls[1].headers["If-None-Match"], 'W/"v1"');
  assert.equal(run.calls[1].headers["Cache-Control"], "max-age=0");
  assert.equal(saved(store).etag, '"v2"');
});

test("304 changes only checkedAt and does not notify tabs", async () => {
  const { store, run } = await downloaded();
  const before = copy(saved(store));
  run.sent.length = 0;
  run.respond(notModified);
  await new Promise(resolve => setTimeout(resolve, 5));
  const answer = await run.send("check");
  await settle();
  assert.equal(answer.check.status, "current");
  assert.equal(run.sent.length, 0);
  const after = copy(saved(store));
  assert.notEqual(after.checkedAt, before.checkedAt);
  assert.deepEqual({ ...after, checkedAt: before.checkedAt }, before);
});

test("a response without an ETag makes the next check a full download", async () => {
  const { store, run } = await downloaded();
  run.respond(ok(snapshot(2, { course: "강좌" })));
  await run.send("check");
  assert.equal(saved(store).etag, null);
  await run.send("check");
  assert.equal(run.calls.at(-1).headers["If-None-Match"], undefined);
});

test("an invalid body, an error status and an older revision change nothing", async () => {
  const { store, run } = await downloaded();
  run.respond(ok(snapshot(2, { course: "강좌" }), '"v2"'));
  await run.send("check");
  const before = JSON.stringify(saved(store));
  for (const respond of [ok({ version: 2, revision: 9, items: "no" }, '"bad"'), () => new Response("<html>", { status: 200 }),
    () => new Response("{}", { status: 503 }), ok(snapshot(1, { course: "과거" }), '"old"')]) {
    run.respond(respond);
    assert.equal((await run.send("check")).check.status, "failed");
    assert.equal(JSON.stringify(saved(store)), before);
  }
});

test("edits reach tabs, survive a restart and a download that changes the same word", async () => {
  const { store, run } = await downloaded();
  run.sent.length = 0;
  await run.send("edit", { word: "course", value: { word: "course", meaning: "과정" } });
  await settle();
  assert.equal(run.sent.length, 1);
  const restarted = worker(store, ok(snapshot(2, { course: "강좌" }), '"v2"'));
  assert.equal(meaning(await restarted.send("view")), "과정");
  const answer = await restarted.send("check");
  assert.equal(meaning(answer), "과정");
  assert.equal(answer.mine[0].shared.meaning, "강좌");
  assert.equal(meaning(await restarted.send("revert", { word: "course" })), "강좌");
});

test("page senders may only read", async () => {
  const { store, run } = await downloaded();
  const before = JSON.stringify(saved(store));
  for (const action of ["edit", "revert", "view", "check", "feedback"]) {
    const answer = await run.send(action, { word: "course", value: null }, PAGE);
    assert.deepEqual(answer, { ok: false, error: "FORBIDDEN" });
  }
  assert.equal(JSON.stringify(saved(store)), before);
  assert.equal(run.listeners.external, undefined);
});

test("the daily check is honoured across worker restarts", async () => {
  const { store } = await downloaded();
  const restarted = worker(store, notModified);
  await restarted.send("read", {}, PAGE);
  restarted.listeners.alarm({ name: "dictionary-check" });
  await settle();
  assert.equal(restarted.calls.length, 0);
  saved(store).checkedAt = new Date(Date.now() - 25 * HOUR).toISOString();
  const nextDay = worker(store, notModified);
  await nextDay.send("read", {}, PAGE);
  await settle();
  assert.equal(nextDay.calls.length, 1);
  await nextDay.send("read", {}, PAGE);
  await settle();
  assert.equal(nextDay.calls.length, 1);
});

test("after a failure automatic checks wait an hour, explicit ones do not", async () => {
  const store = profile();
  const run = worker(store);
  for (let i = 0; i < 5; i++) { await run.send("read", {}, PAGE); await settle(); }
  assert.equal(run.calls.length, 1);
  const restarted = worker(store);
  await restarted.send("read", {}, PAGE);
  await settle();
  assert.equal(restarted.calls.length, 0);
  await restarted.send("check");
  await restarted.send("read", { reconnected: true }, PAGE);
  await settle();
  assert.equal(restarted.calls.length, 2);
  store.local.checkFailedAt = Date.now() - 2 * HOUR;
  restarted.respond(publicV1);
  restarted.listeners.alarm({ name: "dictionary-check" });
  await settle();
  assert.equal(restarted.calls.length, 3);
  assert.equal(store.local.checkFailedAt, undefined);
});

test("install, browser start and network return check, and simultaneous checks share one request", async () => {
  const store = profile();
  let release;
  const run = worker(store, () => new Promise(resolve => { release = () => resolve(publicV1()); }));
  run.listeners.installed();
  run.listeners.startup();
  run.listeners.online();
  const both = [run.send("check"), run.send("check")];
  await settle();
  assert.equal(run.calls.length, 1);
  release();
  const [first, second] = await Promise.all(both);
  assert.deepEqual(first.check, second.check);
  assert.equal(first.check.status, "updated");
});

test("schema 1 migration keeps one draft of each mode and drops the account data", async () => {
  const draft = (word, mode) => ({ word, value: { word, meaning: mode }, mode, baseRevision: 1 });
  const store = profile({ dictionaryState: { schema: 1, initialized: true, revision: 1, downloadedAt: null,
    items: [{ word: "course", revision: 1, value: { word: "course" } }],
    drafts: [draft("a", "pending"), { ...draft("b", "conflict"), conflict: { id: 1 } }, draft("c", "local")] } });
  store.session = { translatorAuth: { token: "t" }, translatorConnection: {} };
  store.badge = "1";
  store.alarms.set("dictionary-upload", {});
  const run = worker(store);
  const view = await run.send("view");
  await settle();
  assert.deepEqual(["a", "b", "c", "course"].map(word => view.terms.some(row => row.word === word)), [true, true, true, true]);
  assert.deepEqual(saved(store).edits.map(row => row.value.meaning), ["pending", "conflict", "local"]);
  assert.equal(saved(store).schema, 2);
  assert.equal(saved(store).revision, 1);
  assert.equal(saved(store).etag, null);
  assert.deepEqual(store.session, {});
  assert.equal(store.badge, "");
  assert.deepEqual([...store.alarms.keys()], ["dictionary-check"]);
});

test("an unreadable state is left alone", async () => {
  const unknown = { schema: 9, secret: "keep" };
  const store = profile({ dictionaryState: unknown });
  const run = worker(store, publicV1);
  assert.equal((await run.send("read", {}, PAGE)).ok, false);
  assert.equal((await run.send("edit", { word: "a", value: { word: "a" } })).error, "INVALID_LOCAL_STATE");
  assert.equal((await run.send("check")).ok, false);
  assert.deepEqual(saved(store), unknown);
});

test("feedback is sent as a guest and only reports the server's error", async () => {
  const run = worker(profile(), () => new Response("{}", { status: 201 }));
  assert.deepEqual(await run.send("feedback", { content: "제안", userPassword: "pw" }), { ok: true });
  const [call] = run.calls;
  assert.equal(call.url, "https://api.jace-s.com/udemy-translator/feedback");
  assert.equal(call.method, "POST");
  assert.equal(call.credentials, "omit");
  assert.deepEqual(JSON.parse(call.body), { content: "제안", userPassword: "pw" });
  assert.equal(call.headers.Authorization, undefined);
  run.respond(() => new Response(JSON.stringify({ error: "RATE_LIMITED" }), { status: 429 }));
  assert.deepEqual(await run.send("feedback", { content: "제안", userPassword: "pw" }), { ok: false, error: "RATE_LIMITED" });
});
