/*
 * Developer term dictionary.
 * Each row is a term with an optional Korean meaning:
 * - A term without a meaning is kept in English: it is replaced with a [[n]]
 *   placeholder before translation and restored afterwards.
 * - A term with a meaning is replaced with that meaning instead of the word.
 * Rows come from dictionary.json (dictionary branch). The bundled list in
 * dictionary-terms.js is used when that file cannot be used.
 */
(() => {
  "use strict";

  const root = typeof window !== "undefined" ? window : globalThis;
  const bundled = root.__udemyQuizTranslatorTerms || {};

  // The translator sometimes adds a bracket ("[[[0]]"); absorb extras.
  const PLACEHOLDER = /\[*\[\[\s*(\d+)\s*\]\]\]*/g;

  function escapeTerm(term) {
    return term
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\s+/g, "\\s+");
  }

  // A plural suffix is allowed only after a letter ("instances", "VPCs").
  function termPattern(term) {
    const plural = /[A-Za-z]$/.test(term.trim()) ? "(?:e?s)?" : "";
    return `${escapeTerm(term)}${plural}`;
  }

  // Acronyms ("SAM", "LAG") must not match ordinary words ("Sam", "lag").
  const isAcronym = term => !/[a-z]/.test(term);

  // Lookups ignore case and collapse whitespace.
  const collapse = text => text.trim().replace(/\s+/g, " ");
  const normalize = text => collapse(text).toLowerCase();

  // One regex for all terms, longest first, so "IAM role" wins over "IAM"
  // and "AWS Lambda function" over "AWS Lambda". Case-insensitive terms use
  // an inline (?i:) modifier (Chrome 125+).
  function buildRegex(entries) {
    if (!entries.size) return null;

    const alternatives = [...entries]
      .sort(([a], [b]) => b.length - a.length)
      .map(([term, sensitive]) =>
        sensitive ? termPattern(term) : `(?i:${termPattern(term)})`
      );

    return new RegExp(
      `(?<![A-Za-z0-9_\-])(?:${alternatives.join("|")})(?![A-Za-z0-9_])`,
      "g"
    );
  }

  // Rows from the bundled list. Groups match case-insensitively; caseSensitive
  // entries match only with the exact casing.
  function bundledRows() {
    const rows = [];
    for (const word of Object.values(bundled.groups || {}).flat()) rows.push({ word });
    for (const word of bundled.caseSensitive || []) rows.push({ word, exact: true });
    return rows;
  }

  // One row per word. Duplicates are merged: exact wins, and a meaning is kept
  // if any duplicate has one.
  function normalizeRows(rows) {
    const byWord = new Map();
    for (const row of rows) {
      const word = typeof row.word === "string" ? row.word.trim() : "";
      if (!word) continue;

      const previous = byWord.get(word);
      const meaning = typeof row.meaning === "string" ? row.meaning.trim() : "";
      byWord.set(word, {
        word,
        exact: Boolean(previous?.exact || row.exact === true),
        meaning: meaning || previous?.meaning || ""
      });
    }
    return [...byWord.values()];
  }

  let termRegex = null;
  let spelledRows = new Map();
  let foldedRows = new Map();
  let size = 0;

  /**
   * Rebuild the matcher from rows: [{ word, meaning?, exact? }].
   * Called with no argument, it uses the bundled list.
   */
  function configure(rows = bundledRows()) {
    const terms = normalizeRows(rows);
    const entries = new Map();
    spelledRows = new Map();
    foldedRows = new Map();

    for (const { word, exact, meaning } of terms) {
      const sensitive = exact || isAcronym(word);
      const row = { word, meaning, sensitive };
      entries.set(word, sensitive);
      spelledRows.set(collapse(word), row);
      if (!sensitive) {
        const key = normalize(word);
        foldedRows.set(key, foldedRows.has(key) ? null : row);
      }
    }

    termRegex = buildRegex(entries);
    size = entries.size;
  }

  function resolveTerm(surface) {
    const row = spelledRows.get(collapse(surface)) ?? foldedRows.get(normalize(surface));
    if (row) return { row, base: surface, suffix: "" };
    for (const pattern of [/es$/i, /s$/i]) {
      const suffix = surface.match(pattern)?.[0];
      if (!suffix) continue;
      const base = surface.slice(0, -suffix.length);
      const exact = spelledRows.get(collapse(base));
      const plural = exact && (!exact.sensitive || suffix === suffix.toLowerCase())
        ? exact : foldedRows.get(normalize(base));
      if (plural) return { row: plural, base, suffix };
    }
  }

  function spellingFor(surface, resolved) {
    if (!resolved || resolved.row.meaning || resolved.row.sensitive) return surface;
    const parts = collapse(resolved.row.word).split(" ");
    let i = 0;
    return resolved.base.replace(/\S+/g, () => parts[i++]) + resolved.suffix;
  }

  configure();

  /**
   * Replace dictionary terms with [[n]] placeholders.
   * Returns { text, terms, meanings } where terms[n] is the original surface text
   * and meanings[n] is the Korean meaning. spellings[n] is the replacement
   * for terms kept in English when the match ignores case.
   */
  function protect(source) {
    const terms = [];
    const meanings = [];
    const spellings = [];
    if (!source || /\[\[\s*\d+\s*\]\]/.test(source)) {
      return { text: source || "", terms, meanings, spellings };
    }

    if (!termRegex) return { text: source, terms, meanings, spellings };

    const text = source.replace(termRegex, match => {
      terms.push(match);
      const resolved = resolveTerm(match);
      meanings.push(resolved?.row.meaning || undefined);
      spellings.push(spellingFor(match, resolved));
      return `[[${terms.length - 1}]]`;
    });

    return { text, terms, meanings, spellings };
  }

  /**
   * Put the terms back: a term with a meaning becomes its meaning, a kept term
   * its registered English spelling. Returns null when any placeholder was lost, so the caller
   * can fall back to a plain translation.
   */
  function restore(translated, terms, meanings = [], spellings = []) {
    if (!terms.length) return translated;

    const seen = new Set();
    const restored = translated.replace(PLACEHOLDER, (match, n) => {
      const index = Number(n);
      if (index >= terms.length) return match;
      seen.add(index);
      return meanings[index] || spellings[index] || terms[index];
    });

    return seen.size === terms.length ? restored : null;
  }

  function canonicalize(text) {
    return termRegex ? text.replace(termRegex, match => spellingFor(match, resolveTerm(match))) : text;
  }

  root.__udemyQuizTranslatorDictionary = {
    protect,
    restore,
    canonicalize,
    configure,
    bundledRows,
    normalizeRows,
    get size() {
      return size;
    }
  };
})();
