/*
 * Persistent dictionary state: a downloaded public layer plus the user's local edits.
 * The public layer is the last download, or the bundled list when nothing was downloaded.
 */
(() => {
  "use strict";
  const LIMIT = 10000;
  const clone = value => JSON.parse(JSON.stringify(value));
  // Values are normalized terms (fixed key order) or null, so text comparison is exact.
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

  function normalizeTerm(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || typeof raw.word !== "string" ||
      !raw.word.trim() || raw.word.length > 200 || Object.keys(raw).some(key => !["word", "meaning", "exact"].includes(key)) ||
      (raw.meaning !== undefined && (typeof raw.meaning !== "string" || raw.meaning.length > 200)) ||
      (raw.exact !== undefined && typeof raw.exact !== "boolean")) throw new Error("INVALID_TERM");
    const term = { word: raw.word.trim() };
    if (raw.meaning?.trim()) term.meaning = raw.meaning.trim();
    if (raw.exact === true) term.exact = true;
    return term;
  }

  function initial() {
    return { schema: 2, initialized: false, etag: null, revision: 0, items: [], edits: [], downloadedAt: null, checkedAt: null };
  }

  // Returns a schema 2 state. Anything unknown or unreadable throws, so it is never overwritten.
  function load(saved) {
    if (saved === undefined) return initial();
    if (saved?.schema === 2 && Array.isArray(saved.items) && Array.isArray(saved.edits)) return saved;
    if (saved?.schema !== 1 || !Array.isArray(saved.items) || !Array.isArray(saved.drafts)) throw new Error("INVALID_LOCAL_STATE");
    // Every draft, whatever its mode, is a word the user typed (or removed) and stays theirs.
    const edits = saved.drafts.map(draft => {
      if (typeof draft?.word !== "string" || draft.value === undefined) throw new Error("INVALID_LOCAL_STATE");
      return { word: draft.word, value: draft.value };
    });
    // The ETag of the saved public layer is unknown, so the next check downloads everything.
    return { ...initial(), initialized: saved.initialized === true, revision: saved.revision || 0,
      items: saved.items, edits, downloadedAt: saved.downloadedAt || null };
  }

  function validateSnapshot(raw) {
    if (raw?.version !== 2 || !Number.isSafeInteger(raw.revision) || raw.revision < 0 || !Array.isArray(raw.items)) throw new Error("INVALID_DICTIONARY");
    const seen = new Set();
    const items = raw.items.map(row => {
      const word = normalizeTerm({ word: row?.word }).word;
      if (seen.has(word) || !Number.isSafeInteger(row.revision) || row.revision < 1 || row.revision > raw.revision) throw new Error("INVALID_DICTIONARY");
      seen.add(word);
      const value = row.value === null ? null : normalizeTerm(row.value);
      if (value && value.word !== word) throw new Error("INVALID_DICTIONARY");
      return { word, revision: row.revision, value };
    });
    if (items.filter(item => item.value).length > LIMIT) throw new Error("INVALID_DICTIONARY");
    return { revision: raw.revision, items };
  }

  // Map of word to public term. Removed words (null tombstones) are absent.
  function publicTerms(state, bundled) {
    if (!state.initialized) return new Map(bundled.map(term => [term.word, term]));
    return new Map(state.items.filter(item => item.value).map(item => [item.word, item.value]));
  }

  // Replaces the public layer. Edits are never touched, even one that now equals the
  // public value: the user's value stays theirs if the public one changes again.
  function download(state, raw, etag, bundled, now = new Date().toISOString()) {
    const snapshot = validateSnapshot(raw);
    if (state.initialized && snapshot.revision < state.revision) throw new Error("OLDER_SERVER_DICTIONARY");
    const before = publicTerms(state, bundled);
    Object.assign(state, { initialized: true, items: snapshot.items, revision: snapshot.revision,
      etag: etag || null, downloadedAt: now, checkedAt: now });
    const after = publicTerms(state, bundled);
    const counts = { added: 0, changed: 0, removed: 0 };
    for (const [word, term] of after) {
      if (!before.has(word)) counts.added++;
      else if (!same(before.get(word), term)) counts.changed++;
    }
    for (const word of before.keys()) if (!after.has(word)) counts.removed++;
    return counts;
  }

  function merged(state, bundled) {
    const terms = publicTerms(state, bundled);
    for (const { word, value } of state.edits) {
      if (value) terms.set(word, value); else terms.delete(word);
    }
    return terms;
  }

  // At most LIMIT terms. A download can push the combined size over it; then the user's
  // own values all stay and public words at the end are left out (still saved).
  function effective(state, bundled) {
    const terms = merged(state, bundled);
    if (terms.size <= LIMIT) return [...terms.values()];
    const mine = state.edits.map(entry => entry.value).filter(Boolean);
    for (const term of mine) terms.delete(term.word);
    return [...mine, ...terms.values()].slice(0, LIMIT);
  }

  const omitted = (state, bundled) => Math.max(0, merged(state, bundled).size - LIMIT);

  function revert(state, word) {
    state.edits = state.edits.filter(entry => entry.word !== word);
  }

  function edit(state, word, raw, bundled) {
    word = normalizeTerm({ word }).word;
    const value = raw === null ? null : normalizeTerm(raw);
    if (value && value.word !== word) throw new Error("WORD_MISMATCH");
    if (same(value, publicTerms(state, bundled).get(word) ?? null)) return revert(state, word);
    if (value) {
      const current = merged(state, bundled);
      if (!current.has(word) && current.size >= LIMIT) throw new Error("DICTIONARY_FULL");
    }
    const previous = state.edits.find(entry => entry.word === word);
    if (previous) previous.value = value;
    else state.edits.push({ word, value });
  }

  const api = { LIMIT, initial, load, normalizeTerm, validateSnapshot, publicTerms, download, effective, omitted, edit, revert, clone };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.DictionarySync = api;
})();
