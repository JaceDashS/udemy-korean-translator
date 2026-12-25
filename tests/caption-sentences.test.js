const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
require("../sentences.js");
const { transcriptSentences, liveSentences } = globalThis.__udemyCaptionSentences;

test("automatic captions accept Japanese punctuation and bound incomplete live text at cue boundaries", () => {
  const captions = liveSentences("ja");
  assert.deepEqual(captions(["今日は"]), []);
  assert.deepEqual(captions(["日本語を勉強します。"]), ["今日は 日本語を勉強します。"]);
  const longCue = "あ".repeat(31);
  assert.deepEqual(captions([longCue]), []);
  assert.deepEqual(captions(["い".repeat(30)]), [longCue + " " + "い".repeat(30)]);
  assert.equal(transcriptSentences(["これは", "句読点のない字幕"], "ja").sentences[0].text, "これは 句読点のない字幕");
});

test("a transcript displays the complete sentence from the first through the last cue", () => {
  const transcript = transcriptSentences(["When you open", "the settings menu", "choose English.", "Now continue."]);
  assert.deepEqual(transcript.sentences, [
    { text: "When you open the settings menu choose English.", last: 2 },
    { text: "Now continue.", last: 3 },
  ]);
  let previous = -1;
  for (const fragment of ["When you\nopen", "the settings menu", "choose English."]) {
    previous = transcript.locate(fragment, previous);
    assert.deepEqual(transcript.byCue[previous], [0]);
  }
  assert.deepEqual(transcript.byCue[transcript.locate("Now continue.", previous)], [1]);
});

test("the overlay can recover its sentence from the middle without guessing duplicate cues", () => {
  const transcript = transcriptSentences(["Good.", "Dr. Kim is here.", "Good.", "Thank you."]);
  assert.equal(transcript.locate("Good.", -1), -1);
  assert.deepEqual(transcript.byCue[transcript.locate("Dr. Kim is here.", -1)], [1]);
  assert.equal(transcript.locate("Good.", 1), 2);
  assert.equal(transcript.locate("Missing cue", 2), -1);
});

// Runs the real caption.js on a fake page. Without rows there is no transcript panel.
async function controller({ rows, storage = {} } = {}) {
  const rect = { left: 0, top: 0, right: 800, bottom: 450, width: 800, height: 450 };
  const languagesStarted = [];
  const element = () => ({
    style: {}, classList: { toggle() {}, remove() {} },
    getBoundingClientRect: () => rect,
    listeners: {}, addEventListener(name, callback) { this.listeners[name] = callback; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    remove() {},
    removeEventListener() {}, append(...children) {
      for (const child of children) if (typeof child === "object") child.parentElement = this;
    },
  });
  const video = { ...element(), textTracks: [], currentTime: 0 };
  const cue = { ...element(), textContent: "" };
  const panel = rows ? { querySelectorAll: () => rows.map(textContent => ({ textContent })) } : null;
  let tick;
  const created = [];
  const document = {
    head: element(), body: element(), documentElement: element(),
    createElement(tag) {
      const node = element();
      node.tag = tag;
      created.push(node);
      return node;
    },
    addEventListener() {},
    querySelector: selector => selector.includes("transcript-panel") ? panel : cue,
    querySelectorAll: selector => selector === "video" ? [video] : [cue],
  };
  const core = {
    async translate(text) { return "Translated: " + text; },
    async startCaption(language) {
      languagesStarted.push(language);
      return { async translate(text) { return language + ": " + text; } };
    },
    dictionaryVersion: () => 1, onReady: ready => ready(),
  };
  const ctx = vm.createContext({ document, __udemyKoreanTranslator: core,
    __udemyCaptionSentences: globalThis.__udemyCaptionSentences, location: { pathname: "/lecture" },
    localStorage: { getItem: key => storage[key] ?? null, setItem: (key, value) => { storage[key] = value; } }, innerWidth: 900, innerHeight: 700, console,
    MutationObserver: class { observe() {} disconnect() {} }, setInterval: callback => { tick = callback; } });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(require.resolve("../caption.js"), "utf8"), ctx);
  const overlay = created.find(node => node.id === "udemy-ko-caption-overlay");
  const settle = () => new Promise(resolve => setImmediate(resolve));
  await settle();
  tick();
  await settle();
  const controls = created.filter(node => ["button", "label", "input", "select", "dialog", "textarea"].includes(node.tag));
  const hint = created.find(node => node.id === "udemy-ko-caption-original-hint");
  return { cue, tick: () => tick(), settle, overlay, controls, hint, languagesStarted, storage };
}

test("the caption controller keeps the complete translation through the last transcript fragment", async () => {
  const { cue, tick, settle, overlay, controls, languagesStarted } = await controller({
    rows: ["When you open", "the settings menu", "choose English.", "Now continue."] });
  assert.deepEqual(controls.map(node => node.tag), ["button", "label", "input"]);
  for (const fragment of ["When you open", "", "the settings menu", "choose English."]) {
    cue.textContent = fragment;
    tick();
    assert.equal(overlay.textContent, "Translated: When you open the settings menu choose English.");
  }
  cue.textContent = "";
  tick();
  assert.equal(overlay.textContent, "");
  cue.textContent = "Now continue.";
  tick();
  assert.equal(overlay.textContent, "Translated: Now continue.");
  cue.textContent = "日本語の字幕です。";
  tick();
  await settle();
  tick();
  assert.deepEqual(languagesStarted, ["ja"]);
  assert.equal(overlay.textContent, "ja: 日本語の字幕です。");
  cue.getAttribute = name => name === "lang" ? "es-MX" : null;
  cue.textContent = "Esta es una prueba.";
  tick();
  await settle();
  tick();
  assert.deepEqual(languagesStarted, ["ja", "es"]);
  assert.equal(overlay.textContent, "es: Esta es una prueba.");
  const [toggle, , original] = controls;
  original.checked = true;
  original.listeners.change();
  assert.equal(overlay.textContent, "Esta es una prueba.\nes: Esta es una prueba.");
  toggle.listeners.click();
  assert.equal(toggle.textContent, "한국어 CC 시작");
  assert.equal(overlay.textContent, "");
});

test("Korean captions disable the original checkbox until the captions change", async () => {
  const storage = { udemyKoreanCaptionOriginal: "1" };
  const { cue, tick, settle, overlay, controls, hint, languagesStarted } = await controller({ storage });
  const [toggle, , original] = controls;
  const show = async text => {
    cue.textContent = text;
    tick();
    await settle();
    tick();
    await settle();
    tick();
  };
  assert.equal(original.disabled, false);
  await show("설정 메뉴를 엽니다.");
  assert.equal(original.disabled, true);
  assert.equal(original["aria-describedby"], hint.id);
  assert.equal(hint.textContent, "이미 한국어 자막이 설정되어 있습니다. 영어 자막으로 바꾸면 원문을 함께 볼 수 있습니다.");
  assert.equal(original.checked, true);
  assert.equal(overlay.textContent, "ko: 설정 메뉴를 엽니다.");

  // One English line, however long it stays, does not change the language. Neither do two apart.
  await show("AWS EC2");
  await show("AWS EC2");
  await show("");
  await show("네");
  await show("Amazon S3");
  assert.equal(original.disabled, true);
  assert.deepEqual(languagesStarted, ["ko"]);

  await show("Then choose settings.");
  assert.equal(original.disabled, false);
  assert.equal(original["aria-describedby"], undefined);
  assert.deepEqual(languagesStarted, ["ko", "en"]);
  assert.equal(overlay.textContent, "Then choose settings.\nTranslated: Then choose settings.");
  assert.deepEqual(storage, { udemyKoreanCaptionOriginal: "1" });

  // The checkbox follows the captions while the Korean captions are off.
  toggle.listeners.click();
  await show("이제 저장합니다.");
  assert.equal(original.disabled, true);
  await show("Now save it.");
  await show("Then close the menu.");
  assert.equal(original.disabled, false);
  assert.equal(original.checked, true);
});
