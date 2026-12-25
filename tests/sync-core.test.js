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
  Sync.download(state, snapshot(1, { course: "강의", token: "" }), '"a"');
  return state;
};
const meaningOf = (state, word = "course") => Sync.effective(state, bundled).find(row => row.word === word)?.meaning;

test("bundled words are the public layer until the first download", () => {
  const state = Sync.initial();
  assert.deepEqual(Sync.effective(state, bundled), bundled);
  Sync.edit(state, "new", { word: "new" });
  assert.deepEqual(Sync.effective(state, bundled).map(row => row.word), ["token", "course", "new"]);
});

test("a download replaces the public layer and keeps the user's words", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("과정"));
  Sync.download(state, snapshot(2, { course: "강좌", token: null, agent: "" }), '"b"');
  assert.deepEqual(Sync.effective(state, bundled).map(row => row.word), ["course", "agent"]);
  assert.equal(meaningOf(state), "과정");
  assert.equal(state.etag, '"b"');
  assert.deepEqual(state.edits, [{ word: "course", value: term("과정") }]);
});

test("an older or invalid download changes nothing", () => {
  const state = downloaded();
  Sync.download(state, snapshot(3, { course: "강좌" }), '"c"');
  const before = JSON.stringify(state);
  assert.throws(() => Sync.download(state, snapshot(2, { course: "과거" }), '"old"'), /OLDER_SERVER_DICTIONARY/);
  assert.throws(() => Sync.download(state, { version: 2, revision: 4, items: [{ word: "x", revision: 9, value: null }] }, '"x"'), /INVALID_DICTIONARY/);
  assert.equal(JSON.stringify(state), before);
});

test("a word equal to the public value is stored and stays the user's", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("강의"));
  assert.deepEqual(state.edits, [{ word: "course", value: term("강의") }]);
  Sync.download(state, snapshot(2, { course: "수업" }), '"b"');
  assert.equal(meaningOf(state), "강의");
});

test("removing a word brings the public value back", () => {
  const state = downloaded();
  Sync.edit(state, "course", term("과정"));
  Sync.remove(state, "course");
  assert.equal(meaningOf(state), "강의");
  assert.deepEqual(state.edits, []);
});

test("a term is required: hiding no longer exists", () => {
  assert.throws(() => Sync.edit(downloaded(), "course", null), /INVALID_TERM/);
});

test("hidden edits are dropped and every edit with a value stays", () => {
  const state = downloaded();
  state.edits = [{ word: "course", value: null }, { word: "a", value: { word: "a" } }, { word: "token", value: null }];
  assert.deepEqual(Sync.dropHidden(state), ["course", "token"]);
  assert.deepEqual(state.edits, [{ word: "a", value: { word: "a" } }]);
  assert.equal(meaningOf(state), "강의");
});

test("over 10,000 combined terms a download keeps every own word and limits only the applied list", () => {
  const state = Sync.initial();
  for (const word of ["mine-1", "mine-2"]) Sync.edit(state, word, { word });
  const full = Object.fromEntries(Array.from({ length: 10000 }, (_, i) => [`w${i}`, ""]));
  Sync.download(state, snapshot(1, full), '"full"');
  const terms = Sync.effective(state, bundled);
  assert.equal(terms.length, 10000);
  assert.deepEqual(terms.slice(0, 2), [{ word: "mine-1" }, { word: "mine-2" }]);
  assert.equal(state.items.length, 10000);
  // The limit for adding counts the user's words only.
  Sync.edit(state, "mine-3", { word: "mine-3" });
  assert.equal(state.edits.length, 3);
});

test("the user can save 10,000 own words and no more", () => {
  const state = downloaded();
  state.edits = Array.from({ length: 10000 }, (_, i) => ({ word: `w${i}`, value: { word: `w${i}` } }));
  assert.throws(() => Sync.edit(state, "one-more", { word: "one-more" }), /DICTIONARY_FULL/);
  Sync.edit(state, "w0", term("내 뜻", "w0"));
});

test("terms are validated and prototype-like or case-variant words stay distinct", () => {
  const state = downloaded();
  for (const word of ["SAM", "sam", "__proto__"]) Sync.edit(state, word, { word });
  assert.equal(Sync.effective(Sync.clone(state), bundled).length, 5);
  assert.throws(() => Sync.edit(state, "bad", { word: "bad", executable: "code" }), /INVALID_TERM/);
  assert.throws(() => Sync.edit(state, "bad", { word: "x".repeat(201) }), /INVALID_TERM|WORD_MISMATCH/);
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
