/*
 * Sends changed words to the developer after the user agreed once. The choice, the random client ID,
 * the waiting words and the waiting delete requests are stored apart from the dictionary.
 * Nothing here is ever reported to the user, and editing never waits for the network.
 */
(() => {
  "use strict";
  const KEY = "sharing";
  const ALARM = "dictionary-share";
  const MAX_ITEMS = 50;
  const MAX_BYTES = 12 * 1024;
  const HOUR = 60 * 60 * 1000;
  // A run sets aside at most this many words the server refuses as a request, then waits.
  const MAX_HELD = 3;
  const initial = () => ({ choice: null, clientId: null, used: false, counter: 0, pending: [], sent: [], forget: [], waitUntil: 0 });
  const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;

  // dictionary() resolves to { edits, shared }; post(path, body) resolves to { status, data, retryAfter }.
  function create({ dictionary, post }) {
    let queue = Promise.resolve();
    let running;
    let again = false;

    const read = async () => ({ ...initial(), ...(await chrome.storage.local.get(KEY))[KEY] });

    function update(change) {
      const run = queue.then(async () => {
        const data = await read();
        const before = JSON.stringify(data);
        const result = await change(data);
        if (JSON.stringify(data) !== before) await chrome.storage.local.set({ [KEY]: data });
        return result;
      });
      queue = run.catch(() => {});
      return run;
    }

    // About a minute after the first change, so a series of edits goes out together.
    async function schedule() {
      if (!await chrome.alarms.get(ALARM)) chrome.alarms.create(ALARM, { delayInMinutes: 1 });
    }

    async function choice() {
      await queue;
      return (await read()).choice;
    }

    async function choose(next) {
      if (next !== "on" && next !== "off") throw new Error("INVALID_CHOICE");
      await update(async data => {
        if (data.choice === next) return;
        if (next === "on") {
          const { edits } = await dictionary();
          Object.assign(data, { choice: next, clientId: crypto.randomUUID(), used: false, sent: [],
            pending: edits.map(({ word }) => ({ word, rev: ++data.counter })) });
        } else {
          if (data.used) data.forget.push(data.clientId);
          Object.assign(data, { choice: next, clientId: null, used: false, sent: [], pending: [] });
        }
      });
      if (next === "on") await schedule();
      else void flush();
    }

    // Call after the dictionary was saved, so a send that follows reads the new value.
    async function changed(word) {
      const waiting = await update(data => {
        if (data.choice !== "on") return false;
        data.pending = data.pending.filter(entry => entry.word !== word);
        data.pending.push({ word, rev: ++data.counter });
        return true;
      });
      if (waiting) await schedule();
    }

    // The next request, built from the current values. Words changed after upTo wait for the next run.
    function compose(limit, upTo) {
      return update(async data => {
        if (data.choice !== "on" || !data.pending.length) return null;
        const { edits, shared } = await dictionary();
        const mine = new Map(edits.map(entry => [entry.word, entry.value]));
        const sent = new Set(data.sent);
        const dropped = new Set();
        const entries = [];
        const items = [];
        for (const entry of data.pending) {
          if (entry.held || entry.rev > upTo) continue;
          const { word } = entry;
          const value = mine.get(word);
          const reverted = !mine.has(word) || JSON.stringify(value) === JSON.stringify(shared.get(word) ?? null);
          if (reverted && !sent.has(word)) { dropped.add(word); continue; }
          const item = reverted ? { word, withdraw: true } : { word, value };
          if (items.length >= limit || bytes({ clientId: data.clientId, items: [...items, item] }) > MAX_BYTES) break;
          items.push(item);
          entries.push(entry);
        }
        data.pending = data.pending.filter(entry => !dropped.has(entry.word));
        if (!items.length) return null;
        // Recorded before the request: a lost response must still lead to a withdraw or delete.
        data.used = true;
        const fresh = items.filter(item => !item.withdraw && !sent.has(item.word)).map(item => item.word);
        data.sent = [...sent, ...fresh];
        return { clientId: data.clientId, items, entries, fresh };
      });
    }

    // Words the server certainly did not store are not "sent", so reverting them needs no request.
    function unmark(batch, words) {
      return update(data => {
        if (data.clientId !== batch.clientId) return;
        const dropped = new Set(batch.fresh.filter(word => !words || words.includes(word)));
        data.sent = data.sent.filter(word => !dropped.has(word));
      });
    }

    // Network errors wait for the next trigger. Server answers also set the earliest next request.
    async function wait({ status, retryAfter }) {
      if (status === 0) return;
      const delay = status === 429 && retryAfter > 0 ? Math.min(Math.max(retryAfter * 1000, 60000), 24 * HOUR) : HOUR;
      const waitUntil = Date.now() + delay;
      await update(data => { data.waitUntil = waitUntil; });
      chrome.alarms.create(ALARM, { when: waitUntil });
    }

    async function send() {
      const upTo = (await read()).counter;
      const tried = new Set();
      let limit = MAX_ITEMS;
      let held = 0;
      for (;;) {
        await queue;
        const data = await read();
        const remaining = data.waitUntil - Date.now();
        if (remaining > 0 && remaining <= 24 * HOUR) return;

        // Deletes first. One is kept until the server confirms it.
        const old = data.forget.find(id => !tried.has(id));
        if (old) {
          tried.add(old);
          const answer = await post("/suggestions/forget", { clientId: old });
          if (answer.status === 200) await update(next => { next.forget = next.forget.filter(id => id !== old); });
          else if (answer.status !== 400) return wait(answer);
          continue;
        }

        const batch = await compose(limit, upTo);
        if (!batch) return;
        const answer = await post("/suggestions", { clientId: batch.clientId, items: batch.items });
        const done = new Set(batch.entries.map(entry => entry.rev));
        if (answer.status === 200 && Array.isArray(answer.data?.rejected)) {
          await update(next => {
            if (next.clientId !== batch.clientId) return;
            next.pending = next.pending.filter(entry => !done.has(entry.rev));
            const withdrawn = new Set(batch.items.filter(item => item.withdraw).map(item => item.word));
            next.sent = next.sent.filter(word => !withdrawn.has(word));
          });
          await unmark(batch, answer.data.rejected);
          continue;
        }
        if ([400, 403, 413, 429, 503].includes(answer.status)) await unmark(batch);
        if (answer.status === 400 || answer.status === 413) {
          // Never the same request twice: halve it, and set a single refused word aside until it changes.
          if (batch.items.length > 1) { limit = Math.floor(batch.items.length / 2); continue; }
          await update(next => {
            for (const entry of next.pending) if (done.has(entry.rev)) entry.held = true;
          });
          limit = MAX_ITEMS;
          if (++held >= MAX_HELD) return wait(answer);
        } else return wait(answer);
      }
    }

    function flush() {
      if (running) { again = true; return running; }
      running = (async () => {
        try {
          do { again = false; await send(); } while (again);
        } catch (error) {
          console.warn("[Korean Translator] Changed words were not sent.", error.message);
        } finally { running = null; }
      })();
      return running;
    }

    return { ALARM, choice, choose, changed, flush };
  }

  globalThis.DictionarySharing = { create };
})();
