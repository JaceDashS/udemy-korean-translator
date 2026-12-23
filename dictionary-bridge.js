/* The Udemy page can only read dictionary data; editing is extension only. */
(() => {
  let waiting;
  let again = false;
  let reconnected = false;
  async function publish() {
    // A change that arrives during a read needs one more read, or the page would keep the old words.
    if (waiting) { again = true; return; }
    waiting = chrome.runtime.sendMessage({ target: "dictionary", action: "read", reconnected });
    reconnected = false;
    try {
      const answer = await waiting;
      window.postMessage({ source: "udemy-dictionary-extension", ok: answer.ok,
        terms: answer.terms || [], error: answer.error }, window.location.origin);
    } catch (_) {} finally {
      waiting = null;
      if (again) { again = false; void publish(); }
    }
  }
  window.addEventListener("message", event => {
    if (event.source === window && event.data?.source === "udemy-dictionary-page" && event.data.action === "read") void publish();
  });
  window.addEventListener("online", () => { reconnected = true; void publish(); });
  chrome.runtime.onMessage.addListener(message => { if (message?.target === "dictionary-updated") void publish(); });
  void publish();
})();
