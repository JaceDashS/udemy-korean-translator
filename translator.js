/*
 * Korean Translator for Udemy: shared translation core.
 * Used by the quiz (content.js) and the captions (caption.js).
 * - The shared English quiz translator and optional caption language pairs
 * - A persistent dictionary supplied by the isolated extension bridge
 * - One translation cache
 */
(() => {
  "use strict";

  const KEY = "__udemyKoreanTranslator";
  if (window[KEY]) return;

  const LOG = "[Korean Translator]";
  const LANGS = { sourceLanguage: "en", targetLanguage: "ko" };
  const CACHE_LIMIT = 1000;
  const BRIDGE_WAIT_MS = 3000;

  let translator = null;
  let creating = null;
  const readyCallbacks = new Set();
  const progressCallbacks = new Set();
  const cache = new Map();
  const captionModels = new Map();
  const dictionary = window.__udemyQuizTranslatorDictionary;

  // ---- Dictionary terms ----------------------------------------------------

  const GLOSSARY_LIMITS = { terms: 10000, length: 200 };

  // The file is data only: every row needs a short word, and may have a string
  // meaning and a boolean exact flag. Anything else is rejected.
  function isValidTerms(terms) {
    if (!Array.isArray(terms) || terms.length > GLOSSARY_LIMITS.terms) return false;

    return terms.every(
      row =>
        row &&
        typeof row === "object" &&
        typeof row.word === "string" &&
        row.word.trim().length > 0 &&
        row.word.length <= GLOSSARY_LIMITS.length &&
        (row.meaning == null ||
          (typeof row.meaning === "string" && row.meaning.length <= GLOSSARY_LIMITS.length)) &&
        (row.exact === undefined || typeof row.exact === "boolean")
    );
  }

  // The page receives dictionary data only. dictionary.js already holds the bundled words,
  // so translation waits briefly for the saved dictionary and then works either way.
  let completeInitialLoad;
  let glossarySignature;
  let dictionaryVersion = 0;
  const glossaryReady = new Promise(resolve => {
    completeInitialLoad = () => {
      dictionaryVersion ||= 1;
      resolve();
    };
  });
  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== window.location.origin || event.data?.source !== "udemy-dictionary-extension") return;
    const data = event.data;
    if (!data.ok || !isValidTerms(data.terms)) {
      console.warn(LOG, "The saved dictionary could not be read; the current words stay in use.", data.error || "");
      completeInitialLoad();
      return;
    }
    const signature = JSON.stringify(data.terms);
    if (signature !== glossarySignature) {
      glossarySignature = signature;
      dictionaryVersion++;
      dictionary?.configure(data.terms);
      cache.clear();
    }
    completeInitialLoad();
  });
  window.postMessage({ source: "udemy-dictionary-page", action: "read" }, window.location.origin);
  setTimeout(completeInitialLoad, BRIDGE_WAIT_MS);

  // ---- Translator ----------------------------------------------------------

  // Creates the translator once. A model download needs a user gesture, so a
  // click handler (caption button, first page click) may call this directly.
  // onProgress receives 0-100 while the model downloads.
  async function start(onProgress) {
    if (translator) return translator;
    if (onProgress) progressCallbacks.add(onProgress);
    if (creating) return creating;

    if (typeof Translator === "undefined" || typeof Translator.create !== "function") {
      console.warn(LOG, "Translator API is unavailable. Chrome 138+ desktop is required.");
      return null;
    }

    creating = (async () => {
      try {
        translator = await Translator.create({
          ...LANGS,
          monitor(m) {
            m.addEventListener("downloadprogress", e => {
              const percent = Math.round(e.loaded * 100);
              for (const callback of progressCallbacks) callback(percent);
            });
          }
        });
        for (const callback of readyCallbacks) callback();
        return translator;
      } catch (error) {
        console.error(LOG, "Failed to start the translator.", error);
        return null;
      } finally {
        creating = null;
        progressCallbacks.clear();
      }
    })();
    return creating;
  }

  function startOnFirstGesture() {
    const begin = () => {
      document.removeEventListener("pointerdown", begin, true);
      document.removeEventListener("keydown", begin, true);
      void start();
    };
    document.addEventListener("pointerdown", begin, true);
    document.addEventListener("keydown", begin, true);
  }

  async function autoStart() {
    if (typeof Translator === "undefined") {
      console.warn(LOG, "Translator API is unavailable. Chrome 138+ desktop is required.");
      return;
    }

    try {
      const availability = await Translator.availability(LANGS);

      if (availability === "available") {
        void start();
      } else if (availability === "downloadable" || availability === "downloading") {
        startOnFirstGesture();
      } else {
        console.warn(LOG, `English to Korean translation is ${availability}.`);
      }
    } catch (error) {
      console.error(LOG, "Failed to check translator availability.", error);
    }
  }

  // ---- Translation -----------------------------------------------------------

  // Kept terms stay in English; pairs are replaced with their Korean meaning.
  // If the translator drops a placeholder, fall back to a plain translation
  // instead of showing a broken sentence.
  async function translateWithDictionary(source) {
    await glossaryReady;
    if (!translator) throw new Error("The translator is not ready.");
    if (!dictionary) return translator.translate(source);

    const { text, terms, meanings, spellings } = dictionary.protect(source);
    if (!terms.length) return translator.translate(source);

    const restored = dictionary.restore(await translator.translate(text), terms, meanings, spellings);
    if (restored !== null) return restored;

    return dictionary.canonicalize(await translator.translate(source));
  }

  // Same text, same promise: the quiz and the captions share the results.
  function translate(source) {
    if (!source) return Promise.resolve("");
    if (cache.has(source)) return cache.get(source);

    const promise = translateWithDictionary(source).catch(error => {
      if (cache.get(source) === promise) cache.delete(source);
      throw error;
    });

    cache.set(source, promise);
    if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
    return promise;
  }

  function startCaption(language, onProgress) {
    if (language === "en") return start(onProgress);
    if (language === "ko") return Promise.resolve({ translate: text => text });
    if (captionModels.has(language)) return captionModels.get(language);
    if (typeof Translator === "undefined") return Promise.resolve(null);
    const attempt = Translator.create({
      sourceLanguage: language,
      targetLanguage: "ko",
      monitor(monitor) {
        if (onProgress) monitor.addEventListener("downloadprogress", event =>
          onProgress(Math.round(event.loaded * 100)));
      },
    }).catch(() => {
      captionModels.delete(language);
      return null;
    });
    captionModels.set(language, attempt);
    return attempt;
  }

  window[KEY] = {
    isReady: () => Boolean(translator),
    dictionaryVersion: () => dictionaryVersion,
    startCaption,
    // Calls back once the translator is ready (at once if it already is).
    onReady(callback) {
      if (translator) {
        callback();
        return;
      }
      readyCallbacks.add(callback);
    },
    translate
  };

  void glossaryReady.then(autoStart);
})();
