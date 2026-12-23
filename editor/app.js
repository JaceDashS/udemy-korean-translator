/* The spreadsheet editor saves local items through the trusted service worker. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const IS_EXTENSION = typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
  const TermFiles = globalThis.__dictionaryTermFiles;
  let model;
  let mine = new Map();
  let lastCheck;
  let page = 1;
  let sorting = { key: "word", direction: 1 };
  let refreshing = false;
  let again = false;
  let editQueue = Promise.resolve();
  const MESSAGES = {
    DICTIONARY_FULL: "단어는 10,000개까지 저장할 수 있습니다.",
    INVALID_TERM: "단어와 뜻은 200자까지 입력할 수 있습니다.",
    INVALID_LOCAL_STATE: "저장된 단어장을 읽을 수 없습니다. 데이터는 그대로 두었습니다."
  };

  function say(text, error = false) { $("status").textContent = text; $("status").className = `status ${error ? "error" : "ok"}`; }
  async function send(action, data = {}) {
    if (!IS_EXTENSION) throw new Error("단어장은 확장 프로그램 안에서 열어주세요.");
    const result = await chrome.runtime.sendMessage({ target: "dictionary", action, ...data });
    if (!result?.ok) throw Object.assign(new Error(MESSAGES[result?.error] || "작업을 마치지 못했습니다. 다시 시도해 주세요."), { code: result?.error });
    return result;
  }

  function button(label, run) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", () => {
      // A focused button would hold back the table redraw.
      element.blur();
      void perform(run);
    });
    return element;
  }

  async function perform(run) {
    try { await run(); await refresh(); }
    catch (error) { say(error.message, true); }
  }

  function status() {
    if (!model) return;
    const time = model.checkedAt
      ? new Date(model.checkedAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : "";
    const parts = time ? [`마지막 확인 ${time}`] : [];
    if (model.checkFailed) parts.push(model.initialized ? "지금은 확인하지 못해 저장된 단어장을 씁니다" : "지금은 확인하지 못해 기본 단어를 씁니다");
    else if (lastCheck?.status === "current") parts.push("이미 최신입니다");
    else if (lastCheck?.status === "updated") parts.push(`추가 ${lastCheck.added} · 변경 ${lastCheck.changed} · 삭제 ${lastCheck.removed}`);
    else if (!time) parts.push("기본 단어를 씁니다");
    if (model.omitted) parts.push(`10,000개를 넘어 공용 단어 ${model.omitted}개는 적용하지 않습니다`);
    $("syncInfo").textContent = parts.join(" · ");
    $("mineCount").textContent = mine.size ? `(${mine.size})` : "";
    // Asked once, when there is something to send. Afterwards only the setting remains.
    const ask = model.sharing === null && mine.size > 0;
    const on = model.sharing === "on";
    $("shareAsk").hidden = !ask;
    $("shareSetting").hidden = ask;
    $("shareState").textContent = on ? "켜짐" : "꺼짐";
    $("shareToggle").textContent = on ? "끄기" : "켜기";
  }

  async function checkNow(reconnected = false) {
    const reload = $("reload");
    reload.disabled = true;
    reload.textContent = "확인 중…";
    try {
      lastCheck = (await send("check", { reconnected })).check;
    } finally {
      reload.disabled = false;
      reload.textContent = "최신 확인";
    }
  }

  async function submitFeedback(event) {
    event.preventDefault();
    const submit = $("sendFeedback");
    if (submit.disabled) return;
    const content = $("feedbackContent").value.trim();
    const password = $("feedbackPassword").value;
    const status = $("feedbackStatus");
    status.textContent = "";
    if (!content) { status.textContent = "피드백 내용을 입력해 주세요."; return; }
    if (!password.trim() || new TextEncoder().encode(password).length > 72) {
      status.textContent = "수정·삭제용 비밀번호를 입력해 주세요. 영문 기준 최대 72자입니다.";
      return;
    }

    const close = $("closeFeedback");
    const text = $("feedbackContent");
    const passwordInput = $("feedbackPassword");
    submit.disabled = close.disabled = text.readOnly = passwordInput.readOnly = true;
    submit.textContent = "보내는 중…";
    try {
      await send("feedback", { content, userPassword: password });
      $("feedbackForm").reset();
      $("feedbackDialog").close();
      say("피드백을 보냈습니다.");
    } catch (error) {
      status.textContent = error.code === "RATE_LIMITED"
        ? "피드백을 잠시 후 다시 보내 주세요."
        : "피드백을 보내지 못했습니다. 내용을 확인하고 다시 시도해 주세요.";
    } finally {
      submit.disabled = close.disabled = text.readOnly = passwordInput.readOnly = false;
      submit.textContent = "보내기";
    }
  }

  async function refresh() {
    if (refreshing) { again = true; return; }
    refreshing = true;
    try {
      do {
        again = false;
        model = await send("view");
        mine = new Map(model.mine.map(entry => [entry.word, entry]));
        status();
        const active = document.activeElement;
        // Redrawing would take the cursor away, so only the marks change while typing.
        if ($("body").contains(active) && active.type === "text") {
          for (const element of $("body").querySelectorAll("tr.term")) decorate(element);
        } else render();
      } while (again);
    } finally { refreshing = false; }
  }

  function save(oldWord, raw) {
    editQueue = editQueue.catch(() => {}).then(async () => {
      const value = raw === null ? null : TermFiles.normalizeTerm(raw);
      if (value) {
        const error = TermFiles.checkTerm(value);
        if (error) throw new Error(MESSAGES.INVALID_TERM);
        if (value.word !== oldWord && model.terms.some(term => term.word === value.word)) throw new Error("같은 단어가 이미 있습니다.");
      }
      // Persist the new word before a rename removes the old local entry.
      if (value) await send("edit", { word: value.word, value });
      if (!value || value.word !== oldWord) await send("edit", { word: oldWord, value: null });
      say("이 PC에 저장했습니다.");
    });
    return editQueue;
  }

  function cell(term, key) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = key;
    input.value = term[key] || "";
    input.maxLength = 200;
    input.autocomplete = "off";
    input.setAttribute("aria-label", `${term.word} ${key === "word" ? "단어" : "뜻"}`);
    input.addEventListener("change", () => {
      const oldWord = term.word;
      const next = { ...term, [key]: input.value.trim() };
      Object.assign(term, next);
      void perform(() => save(oldWord, next));
    });
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      const inputs = [...$("body").querySelectorAll(`input.${key}:not(:disabled)`)];
      const next = inputs[inputs.indexOf(input) + 1];
      input.blur();
      next?.focus();
    });
    input.addEventListener("paste", event => {
      const text = event.clipboardData.getData("text/plain");
      if (!/[\t\n]/.test(text)) return;
      event.preventDefault();
      void perform(() => paste(text));
    });
    return input;
  }

  // The mark line below a row and the row's button, from the user's edit of that word.
  function decorate(element) {
    const term = element.term;
    const entry = mine.get(term.word);
    const hidden = entry?.value === null;
    const differs = entry && !hidden && JSON.stringify(entry.value) !== JSON.stringify(entry.shared);
    const tag = hidden ? "숨김" : differs ? (entry.shared ? "내가 수정함" : "내가 추가함")
      : entry && $("onlyMine").checked ? "공용 값과 같음" : "";

    element.classList.toggle("hidden-term", hidden);
    const number = element.querySelector(".rownum");
    if (element.note) element.note.remove();
    element.note = null;
    number.rowSpan = 1;
    if (tag) {
      const note = document.createElement("tr"); note.className = "note";
      const content = document.createElement("td"); content.colSpan = 4;
      const label = document.createElement("span"); label.className = "tag"; label.textContent = tag;
      content.append(label);
      if (entry.shared) {
        const revert = button("공용 값으로 되돌리기", async () => {
          await editQueue.catch(() => {});
          await send("revert", { word: term.word });
          say("공용 값으로 되돌렸습니다.");
        });
        revert.className = "link";
        content.append(revert);
      }
      note.append(content);
      element.note = note;
      number.rowSpan = 2;
      element.after(note);
    }

    const cell = element.querySelector(".del");
    cell.replaceChildren();
    // A hidden public word is brought back with the revert button instead.
    if (hidden && entry.shared) return;
    const added = entry && !entry.shared;
    const remove = button(added ? "삭제" : "숨기기", () => hidden ? send("revert", { word: term.word }) : save(term.word, null));
    remove.className = "remove";
    cell.append(remove);
  }

  function row(term, number) {
    const element = document.createElement("tr");
    element.className = "term";
    element.term = term;
    const num = document.createElement("td"); num.className = "rownum"; num.textContent = number;
    const word = document.createElement("td"); word.append(cell(term, "word"));
    const meaning = document.createElement("td"); meaning.append(cell(term, "meaning"));
    const exact = document.createElement("td"); exact.className = "check";
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = term.exact === true;
    checkbox.setAttribute("aria-label", `${term.word} 대소문자 구분`);
    checkbox.addEventListener("change", () => { term.exact = checkbox.checked; void perform(() => save(term.word, { ...term })); });
    exact.append(checkbox);
    const remove = document.createElement("td"); remove.className = "del";
    if (mine.get(term.word)?.value === null) {
      for (const input of [word.querySelector("input"), meaning.querySelector("input"), checkbox]) input.disabled = true;
    }
    element.append(num, word, meaning, exact, remove);
    return element;
  }

  // Every term in use, or only the user's edits (hidden words show their public value).
  function listed() {
    if (!$("onlyMine").checked) return model.terms;
    return model.mine.map(entry => entry.value || entry.shared || { word: entry.word });
  }

  function render() {
    if (!model) return;
    const query = $("search").value.toLocaleLowerCase();
    const all = listed();
    const terms = all.filter(term => `${term.word} ${term.meaning || ""}`.toLocaleLowerCase().includes(query));
    terms.sort((a, b) => String(a[sorting.key] || "").localeCompare(String(b[sorting.key] || "")) * sorting.direction);
    const size = Number($("pageSize").value);
    const pages = Math.max(1, Math.ceil(terms.length / size));
    page = Math.max(1, Math.min(page, pages));
    $("count").textContent = `${terms.length} / ${all.length}개`;
    $("pageInfo").textContent = `${page} / ${pages} 페이지`;
    $("firstPage").disabled = $("prevPage").disabled = page === 1;
    $("lastPage").disabled = $("nextPage").disabled = page === pages;
    const rows = terms.slice((page - 1) * size, page * size).map((term, index) => row({ ...term }, (page - 1) * size + index + 1));
    $("body").replaceChildren(...rows);
    for (const element of rows) decorate(element);
    for (const header of document.querySelectorAll("th.sortable")) header.querySelector(".arrow").textContent = header.dataset.key === sorting.key ? (sorting.direction === 1 ? "▲" : "▼") : "";
  }

  async function paste(text) {
    const entries = text.trim().split(/\r?\n/).filter(Boolean).map(line => {
      const [word, meaning = "", exact = ""] = line.split("\t");
      return TermFiles.normalizeTerm({ word, meaning, exact: /^(y|yes|true|1|o|x|v|○|✓)$/i.test(exact.trim()) });
    });
    if (entries.some(term => TermFiles.checkTerm(term)) || new Set(entries.map(term => term.word)).size !== entries.length ||
      entries.some(term => model.terms.some(old => old.word === term.word))) throw new Error("붙여넣기에 중복되거나 올바르지 않은 단어가 있습니다.");
    for (const entry of entries) await save(entry.word, entry);
    page = 1;
  }

  $("openFeedback").addEventListener("click", () => $("feedbackDialog").showModal());
  $("feedbackForm").addEventListener("submit", submitFeedback);
  $("closeFeedback").addEventListener("click", () => $("feedbackDialog").close());
  $("feedbackDialog").addEventListener("cancel", event => { if ($("sendFeedback").disabled) event.preventDefault(); });
  $("feedbackDialog").addEventListener("close", () => {
    $("feedbackPassword").value = "";
    $("feedbackStatus").textContent = "";
  });
  $("reload").addEventListener("click", () => perform(() => checkNow()));
  for (const info of document.querySelectorAll(".share-info")) info.append($("shareInfo").content.cloneNode(true));
  const share = choice => perform(() => send("sharing", { choice }));
  $("shareYes").addEventListener("click", () => share("on"));
  $("shareNo").addEventListener("click", () => share("off"));
  $("shareToggle").addEventListener("click", () => share(model?.sharing === "on" ? "off" : "on"));
  $("onlyMine").addEventListener("change", () => { page = 1; render(); });
  $("addTerm").addEventListener("click", () => perform(async () => {
    const value = { word: $("newWord").value.trim(), meaning: $("newMeaning").value.trim(), exact: $("newExact").checked };
    if (!value.word || model.terms.some(term => term.word === value.word)) throw new Error("빈 단어 또는 중복된 단어입니다.");
    await save(value.word, value);
    $("newWord").value = $("newMeaning").value = "";
    $("newExact").checked = false;
    page = 1;
  }));
  $("search").addEventListener("input", () => { page = 1; render(); });
  $("pageSize").addEventListener("change", () => { page = 1; render(); });
  for (const [name, update] of [["firstPage", () => 1], ["prevPage", () => page - 1], ["nextPage", () => page + 1], ["lastPage", () => Number.MAX_SAFE_INTEGER]]) {
    $(name).addEventListener("click", () => { page = update(); render(); });
  }
  for (const header of document.querySelectorAll("th.sortable")) header.addEventListener("click", () => {
    sorting = { key: header.dataset.key, direction: sorting.key === header.dataset.key ? -sorting.direction : 1 };
    render();
  });
  $("body").addEventListener("focusout", () => setTimeout(() => { if (!$("body").contains(document.activeElement)) render(); }, 0));
  if (IS_EXTENSION) chrome.storage.onChanged.addListener(changes => {
    // Sending words changes nothing on screen unless the choice itself changed.
    const { sharing, ...others } = changes;
    if (sharing && !Object.keys(others).length && sharing.oldValue?.choice === sharing.newValue?.choice) return;
    void refresh().catch(error => say(error.message, true));
  });
  window.addEventListener("online", () => perform(() => checkNow(true)));
  // Show what is saved first, then look for a newer public dictionary.
  void perform(async () => { await refresh(); await checkNow(); });
})();
