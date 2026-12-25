/* The spreadsheet editor saves local items through the trusted service worker. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const IS_EXTENSION = typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
  const TermFiles = globalThis.__dictionaryTermFiles;
  let model;
  let mine = [];
  let page = 1;
  let sorting = { key: "word", direction: 1 };
  let refreshing = false;
  let again = false;
  let editQueue = Promise.resolve();
  const MESSAGES = {
    DICTIONARY_FULL: "단어는 10,000개까지 저장할 수 있습니다.",
    INVALID_TERM: "단어와 뜻은 200자까지 입력할 수 있습니다.",
    INVALID_LOCAL_STATE: "저장된 단어를 읽을 수 없습니다. 데이터는 그대로 두었습니다."
  };

  function say(text, error = false) { $("status").textContent = text; $("status").className = `status ${error ? "error" : "ok"}`; }
  async function send(action, data = {}) {
    if (!IS_EXTENSION) throw new Error("확장 프로그램 안에서 열어주세요.");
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
    // Asked once, when there is something to send. Afterwards only the setting remains.
    const ask = model.sharing === null && mine.length > 0;
    const on = model.sharing === "on";
    $("shareAsk").hidden = !ask;
    $("shareSetting").hidden = ask;
    $("shareState").textContent = on ? "켜짐" : "꺼짐";
    $("shareToggle").textContent = on ? "끄기" : "켜기";
  }

  // Looks for a newer public dictionary. Nothing about it is shown.
  function checkNow(reconnected = false) {
    void send("check", { reconnected }).catch(() => {});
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
        mine = model.mine;
        status();
        const active = document.activeElement;
        // Redrawing would take the cursor away while typing.
        if (!($("body").contains(active) && active.type === "text")) render();
      } while (again);
    } finally { refreshing = false; }
  }

  function save(oldWord, raw) {
    editQueue = editQueue.catch(() => {}).then(async () => {
      const value = TermFiles.normalizeTerm(raw);
      if (TermFiles.checkTerm(value)) throw new Error(MESSAGES.INVALID_TERM);
      if (value.word !== oldWord && mine.some(term => term.word === value.word)) throw new Error("같은 단어가 이미 있습니다.");
      // Persist the new word before a rename removes the old one.
      await send("edit", { word: value.word, value });
      if (value.word !== oldWord) await send("remove", { word: oldWord });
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

  function row(term, number) {
    const element = document.createElement("tr");
    const num = document.createElement("td"); num.className = "rownum"; num.textContent = number;
    const word = document.createElement("td"); word.append(cell(term, "word"));
    const meaning = document.createElement("td"); meaning.append(cell(term, "meaning"));
    const exact = document.createElement("td"); exact.className = "check";
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = term.exact === true;
    checkbox.setAttribute("aria-label", `${term.word} 대소문자 구분`);
    checkbox.addEventListener("change", () => { term.exact = checkbox.checked; void perform(() => save(term.word, { ...term })); });
    exact.append(checkbox);
    const del = document.createElement("td"); del.className = "del";
    const remove = button("삭제", async () => {
      await editQueue.catch(() => {});
      await send("remove", { word: term.word });
      say("삭제했습니다.");
    });
    remove.className = "remove";
    del.append(remove);
    element.append(num, word, meaning, exact, del);
    return element;
  }

  function render() {
    if (!model) return;
    const query = $("search").value.toLocaleLowerCase();
    const terms = mine.filter(term => `${term.word} ${term.meaning || ""}`.toLocaleLowerCase().includes(query));
    terms.sort((a, b) => String(a[sorting.key] || "").localeCompare(String(b[sorting.key] || "")) * sorting.direction);
    const size = Number($("pageSize").value);
    const pages = Math.max(1, Math.ceil(terms.length / size));
    page = Math.max(1, Math.min(page, pages));
    $("count").textContent = `${terms.length} / ${mine.length}개`;
    $("empty").hidden = terms.length > 0;
    $("empty").textContent = mine.length ? "검색 결과가 없습니다." : "아직 추가한 단어가 없습니다. 단어를 추가하면 번역에 바로 쓰입니다.";
    // Paging matters only when the words do not fit the smallest page size.
    $("pager").hidden = mine.length <= 50;
    $("pageInfo").textContent = `${page} / ${pages} 페이지`;
    $("firstPage").disabled = $("prevPage").disabled = page === 1;
    $("lastPage").disabled = $("nextPage").disabled = page === pages;
    const rows = terms.slice((page - 1) * size, page * size).map((term, index) => row({ ...term }, (page - 1) * size + index + 1));
    $("body").replaceChildren(...rows);
    for (const header of document.querySelectorAll("th.sortable")) header.querySelector(".arrow").textContent = header.dataset.key === sorting.key ? (sorting.direction === 1 ? "▲" : "▼") : "";
  }

  async function paste(text) {
    const entries = text.trim().split(/\r?\n/).filter(Boolean).map(line => {
      const [word, meaning = "", exact = ""] = line.split("\t");
      return TermFiles.normalizeTerm({ word, meaning, exact: /^(y|yes|true|1|o|x|v|○|✓)$/i.test(exact.trim()) });
    });
    if (entries.some(term => TermFiles.checkTerm(term)) || new Set(entries.map(term => term.word)).size !== entries.length ||
      entries.some(term => mine.some(old => old.word === term.word))) throw new Error("붙여넣기에 중복되거나 올바르지 않은 단어가 있습니다.");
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
  for (const info of document.querySelectorAll(".share-info")) info.append($("shareInfo").content.cloneNode(true));
  const share = choice => perform(() => send("sharing", { choice }));
  $("shareYes").addEventListener("click", () => share("on"));
  $("shareNo").addEventListener("click", () => share("off"));
  $("shareToggle").addEventListener("click", () => share(model?.sharing === "on" ? "off" : "on"));
  $("addTerm").addEventListener("click", () => perform(async () => {
    const value = { word: $("newWord").value.trim(), meaning: $("newMeaning").value.trim(), exact: $("newExact").checked };
    if (!value.word || mine.some(term => term.word === value.word)) throw new Error("빈 단어 또는 중복된 단어입니다.");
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
  window.addEventListener("online", () => checkNow(true));
  // Show what is saved first, then look for a newer public dictionary.
  void perform(async () => { await refresh(); checkNow(); });
})();
