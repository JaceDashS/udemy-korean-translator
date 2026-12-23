// Runs the real background.js (and the files it imports) with a fake chrome and fetch.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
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
    crypto: globalThis.crypto, TextEncoder,
    fetch: async (url, options) => { calls.push({ url, ...options }); return worker.respond(url, options); } });
  context.importScripts = (...files) => {
    for (const file of files) vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), context, { filename: file });
  };
  worker.respond = respond;
  context.importScripts("background.js");
  const send = (action, data = {}, sender = EDITOR) => new Promise(resolve =>
    listeners.message({ target: "dictionary", action, ...data }, sender, value => resolve(copy(value))));
  // A one-shot alarm is gone once it fired, as in Chrome.
  const fire = name => {
    if (!store.alarms.get(name)?.periodInMinutes) store.alarms.delete(name);
    listeners.alarm({ name });
  };
  return { send, listeners, fire, calls, sent, cleared, respond: next => { worker.respond = next; } };
}

module.exports = { ID, EDITOR, PAGE, HOUR, copy, settle, snapshot, ok, notModified, offline, profile, worker };
