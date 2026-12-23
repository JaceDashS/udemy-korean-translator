const test = require("node:test");
const assert = require("node:assert/strict");
const Sync = require("../sync-core.js");

const term = (meaning, word = "course") => ({ word, meaning });
const snapshot = (revision, values) => ({ version: 2, revision,
  items: Object.entries(values).map(([word, meaning]) => ({ word, revision,
    value: meaning === null ? null : meaning ? { word, meaning } : { word } })) });
const bundled = [{ word: "token" }, { word: "course" }];
const downloaded = () => {
  const state = Sync.initial();
  Sync.download(state, snapshot(1, { course: "강의", token: "" }), '"a"', bundled);
  return state;
};
const meaningOf = (state, word = "course") => Sync.effective(state, bundled).find(row => row.word === word)?.meaning;

test("bundled words are the public layer until the first download", () => {
  const state = Sync.initial();
  assert.deepEqual(Sync.effective(state, bundled), bundled);
  Sync.edit(state, "token", null, bundled);
  Sync.edit(state, "new", { word: "new" }, bundled);
  assert.deepEqual(Sync.effective(state, bundled).map(row => row.word), ["course", "new"]);
});

test("a download replaces the public layer, counts differences and keeps edits", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("과정"), bundled);
  const counts = Sync.download(state, snapshot(2, { course: "강좌", token: null, agent: "" }), '"b"', bundled);
  assert.deepEqual(counts, { added: 1, changed: 1, removed: 1 });
  assert.equal(meaningOf(state), "과정");
  assert.equal(state.etag, '"b"');
  assert.deepEqual(state.edits, [{ word: "course", value: term("과정") }]);
});

test("an older or invalid download changes nothing", () => {
  const state = downloaded();
  Sync.download(state, snapshot(3, { course: "강좌" }), '"c"', bundled);
  const before = JSON.stringify(state);
  assert.throws(() => Sync.download(state, snapshot(2, { course: "과거" }), '"old"', bundled), /OLDER_SERVER_DICTIONARY/);
  assert.throws(() => Sync.download(state, { version: 2, revision: 4, items: [{ word: "x", revision: 9, value: null }] }, '"x"', bundled), /INVALID_DICTIONARY/);
  assert.equal(JSON.stringify(state), before);
});

test("an edit equal to the public value is not kept", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("과정"), bundled);
  Sync.edit(state, "course", term("강의"), bundled);
  Sync.edit(state, "unknown", null, bundled);
  Sync.edit(state, "new", { word: "new" }, bundled);
  Sync.edit(state, "new", null, bundled);
  assert.deepEqual(state.edits, []);
});

test("a kept edit that a download makes equal to the public value stays the user's value", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("과정"), bundled);
  Sync.edit(state, "token", null, bundled);
  Sync.download(state, snapshot(2, { course: "과정", token: null }), '"b"', bundled);
  assert.equal(state.edits.length, 2);
  assert.equal(meaningOf(state), "과정");
  Sync.download(state, snapshot(3, { course: "수업", token: "" }), '"c"', bundled);
  assert.equal(meaningOf(state), "과정");
  assert.equal(Sync.effective(state, bundled).some(row => row.word === "token"), false);
});

test("revert restores the public value", () => {
  const state = downloaded();
  Sync.edit(state, "course", null, bundled);
  Sync.revert(state, "course");
  assert.equal(meaningOf(state), "강의");
});

test("over 10,000 combined terms a download keeps every edit and limits only the applied list", () => {
  const state = Sync.initial();
  for (const word of ["mine-1", "mine-2"]) Sync.edit(state, word, { word }, bundled);
  const full = Object.fromEntries(Array.from({ length: 10000 }, (_, i) => [`w${i}`, ""]));
  Sync.download(state, snapshot(1, full), '"full"', bundled);
  const terms = Sync.effective(state, bundled);
  assert.equal(terms.length, 10000);
  assert.deepEqual(terms.slice(0, 2), [{ word: "mine-1" }, { word: "mine-2" }]);
  assert.equal(state.edits.length, 2);
  assert.equal(state.items.length, 10000);
  assert.equal(Sync.omitted(state, bundled), 2);
  assert.throws(() => Sync.edit(state, "mine-3", { word: "mine-3" }, bundled), /DICTIONARY_FULL/);
  Sync.edit(state, "mine-1", term("내 뜻", "mine-1"), bundled);
  Sync.edit(state, "w0", term("내 뜻", "w0"), bundled);
});

test("terms are validated and prototype-like or case-variant words stay distinct", () => {
  const state = downloaded();
  for (const word of ["SAM", "sam", "__proto__"]) Sync.edit(state, word, { word }, bundled);
  assert.equal(Sync.effective(Sync.clone(state), bundled).length, 5);
  assert.throws(() => Sync.edit(state, "bad", { word: "bad", executable: "code" }, bundled), /INVALID_TERM/);
  assert.throws(() => Sync.edit(state, "bad", { word: "x".repeat(201) }, bundled), /INVALID_TERM|WORD_MISMATCH/);
});

test("schema 1 drafts of every mode become edits", () => {
  const state = Sync.load({ schema: 1, initialized: true, revision: 5, downloadedAt: "2026-01-01T00:00:00.000Z",
    items: [{ word: "course", revision: 5, value: term("강의") }],
    drafts: [
      { word: "course", value: term("과정"), mode: "conflict", conflict: { id: 1 } },
      { word: "a", value: { word: "a" }, mode: "pending" },
      { word: "b", value: null, mode: "local" }
    ] });
  assert.equal(state.schema, 2);
  assert.equal(state.etag, null);
  assert.equal(state.revision, 5);
  assert.deepEqual(state.edits, [{ word: "course", value: term("과정") }, { word: "a", value: { word: "a" } }, { word: "b", value: null }]);
  assert.equal(state.items.length, 1);
});

test("unknown or unreadable states are rejected", () => {
  for (const saved of [null, "text", {}, { schema: 3, items: [], edits: [] }, { schema: 2 }, { schema: 1, items: [], drafts: [{}] }])
    assert.throws(() => Sync.load(saved), /INVALID_LOCAL_STATE/);
});
