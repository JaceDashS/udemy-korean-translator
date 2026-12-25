// Sending changed words to the developer, with the real worker and a fake server.
const test = require("node:test");
const assert = require("node:assert/strict");
const { PAGE, HOUR, copy, settle, snapshot, ok, profile, worker } = require("./helpers/worker.js");

const API = "https://api.jace-s.com/udemy-translator";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const publicDictionary = ok(snapshot(1, { course: "강의", token: "", prompt: "" }), '"v1"');
const reply = (status, body = {}, headers = {}) => () => new Response(JSON.stringify(body), { status, headers });
const accept = (url, options) => new Response(JSON.stringify(url.endsWith("/forget") ? { ok: true }
  : { accepted: JSON.parse(options.body).items.length, rejected: [] }), { status: 200 });
// Answers dictionary requests itself and hands everything else to the given server.
const server = (other = accept) => (url, options) => url.endsWith("/dictionary") ? publicDictionary() : other(url, options);
const down = () => { throw new TypeError("offline"); };

async function idle(run) {
  let count;
  do { count = run.calls.length; await settle(); } while (run.calls.length !== count);
}
const posts = run => run.calls.filter(call => call.method === "POST")
  .map(call => ({ path: call.url.slice(API.length), body: JSON.parse(call.body), bytes: Buffer.byteLength(call.body), call }));
const words = post => post.body.items.map(item => item.word);
const sharing = store => store.local.sharing;
const edit = (run, word, meaning) => run.send("edit", { word, value: { word, meaning } });
const remove = (run, word) => run.send("remove", { word });
const choose = (run, choice) => run.send("sharing", { choice });
async function fire(run, name = "dictionary-share") { run.fire(name); await idle(run); }

async function setup(respond = server()) {
  const store = profile();
  const run = worker(store, respond);
  await run.send("check");
  return { store, run };
}

test("nothing is sent or stored before the answer or after 안 함", async () => {
  const { store, run } = await setup();
  await edit(run, "course", "과정");
  assert.equal((await run.send("view")).sharing, null);
  for (const name of ["dictionary-share", "dictionary-check"]) await fire(run, name);
  run.listeners.online();
  run.listeners.startup();
  await idle(run);
  assert.equal(sharing(store), undefined);
  assert.equal((await choose(run, "off")).sharing, "off");
  await edit(run, "token", "토큰");
  await fire(run);
  assert.equal(sharing(store).clientId, null);
  assert.deepEqual(sharing(store).pending, []);
  assert.deepEqual(posts(run), []);
});

test("agreeing sends earlier words, with nothing else in the body", async () => {
  const { store, run } = await setup();
  await run.send("edit", { word: "course", value: { word: "course", meaning: "과정", exact: true } });
  await edit(run, "token", "토큰");
  assert.equal((await choose(run, "on")).sharing, "on");
  await idle(run);
  assert.deepEqual(posts(run), []);
  assert.deepEqual(copy(store.alarms.get("dictionary-share")), { delayInMinutes: 1 });
  await fire(run);
  const [post] = posts(run);
  assert.equal(post.path, "/suggestions");
  assert.match(post.body.clientId, UUID);
  assert.deepEqual(post.body, { clientId: post.body.clientId, items: [
    { word: "course", value: { word: "course", meaning: "과정", exact: true } }, { word: "token", value: { word: "token", meaning: "토큰" } }] });
  assert.equal(post.call.credentials, "omit");
  assert.deepEqual(copy(post.call.headers), { "Content-Type": "application/json" });
  assert.deepEqual(sharing(store).pending, []);
});

test("offline words wait and go out when the network returns or a page reports it", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  run.respond(down);
  await fire(run);
  assert.equal(sharing(store).pending.length, 1);
  assert.equal(sharing(store).waitUntil, 0);
  run.respond(server());
  run.listeners.online();
  await idle(run);
  assert.deepEqual(sharing(store).pending, []);
  await edit(run, "token", "토큰");
  await run.send("read", { reconnected: true }, PAGE);
  await idle(run);
  assert.deepEqual(sharing(store).pending, []);
  await edit(run, "prompt", "지시문");
  await run.send("check", { reconnected: true });
  await idle(run);
  assert.deepEqual(sharing(store).pending, []);
});

test("waiting words survive a worker restart", async () => {
  const { store, run } = await setup(server(down));
  await choose(run, "on");
  await edit(run, "course", "과정");
  const clientId = sharing(store).clientId;
  const restarted = worker(store, server());
  restarted.listeners.startup();
  await idle(restarted);
  assert.deepEqual(posts(restarted)[0].body, { clientId, items: [{ word: "course", value: { word: "course", meaning: "과정" } }] });
  assert.deepEqual(sharing(store).pending, []);
});

test("a change made while its word is being sent goes out next", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  let release;
  run.respond(server((url, options) => new Promise(resolve => { release = () => resolve(accept(url, options)); })));
  run.fire("dictionary-share");
  await settle();
  await edit(run, "course", "수업");
  release();
  await idle(run);
  assert.equal(posts(run).length, 1);
  assert.equal(sharing(store).pending.length, 1);
  run.respond(server());
  await fire(run);
  assert.equal(posts(run)[1].body.items[0].value.meaning, "수업");
  assert.deepEqual(sharing(store).pending, []);
});

test("reverting needs no request before sending and withdraws after", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  await remove(run, "course");
  await edit(run, "mine", "내 단어");
  await remove(run, "mine");
  await fire(run);
  assert.deepEqual(posts(run), []);
  assert.deepEqual(sharing(store).pending, []);
  await edit(run, "course", "과정");
  await edit(run, "token", "토큰");
  await fire(run);
  await remove(run, "token");
  await edit(run, "course", "강의");
  await fire(run);
  assert.deepEqual(posts(run)[1].body.items, [{ word: "token", withdraw: true }, { word: "course", withdraw: true }]);
  assert.deepEqual(sharing(store).sent, []);
});

test("a word the server refused or rejected needs no withdraw", async () => {
  const { store, run } = await setup(server(reply(403)));
  await choose(run, "on");
  await edit(run, "course", "과정");
  await fire(run);
  await remove(run, "course");
  sharing(store).waitUntil = 0;
  run.respond(server(reply(200, { accepted: 0, rejected: ["token"] })));
  await edit(run, "token", "토큰");
  await fire(run);
  await remove(run, "token");
  await fire(run);
  assert.equal(posts(run).length, 2);
  assert.deepEqual(sharing(store).pending, []);
  assert.deepEqual(sharing(store).sent, []);
});

test("hidden words dropped on load are withdrawn when they had been sent", async () => {
  const { store } = await setup();
  const run = worker(store, server());
  await choose(run, "on");
  await edit(run, "course", "과정");
  await fire(run);
  // As saved by a version that could hide words: course hidden after sending, token hidden and never sent.
  store.local.dictionaryState.edits = [{ word: "course", value: null }, { word: "token", value: null }];
  const upgraded = worker(store, server());
  upgraded.listeners.installed();
  await idle(upgraded);
  await fire(upgraded);
  assert.deepEqual(posts(upgraded).map(post => post.body.items), [[{ word: "course", withdraw: true }]]);
  assert.deepEqual(store.local.dictionaryState.edits, []);
  assert.deepEqual(sharing(store).pending, []);
});

test("a word saved with the public value is listed, not sent and stays the user's", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "강의");
  assert.deepEqual((await run.send("view")).mine, [{ word: "course", meaning: "강의" }]);
  await fire(run);
  assert.deepEqual(posts(run), []);
  run.respond((url, options) => url.endsWith("/dictionary") ? ok(snapshot(2, { course: "수업" }), '"v2"')() : accept(url, options));
  await run.send("check");
  const { terms } = await run.send("read", {}, PAGE);
  assert.equal(terms.find(row => row.word === "course").meaning, "강의");
});

test("changing a sent word to the public value withdraws it", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  await fire(run);
  await edit(run, "course", "강의");
  await fire(run);
  assert.deepEqual(posts(run)[1].body.items, [{ word: "course", withdraw: true }]);
  assert.deepEqual((await run.send("view")).mine, [{ word: "course", meaning: "강의" }]);
});

test("an edit that a download made equal to the public value is not offered as a change", async () => {
  const { run } = await setup();
  await edit(run, "course", "과정");
  run.respond((url, options) => url.endsWith("/dictionary") ? ok(snapshot(2, { course: "과정" }), '"v2"')() : accept(url, options));
  await run.send("check");
  await choose(run, "on");
  await fire(run);
  assert.deepEqual(posts(run), []);
});

test("many words go out in batches of at most 50 items", async () => {
  const { store, run } = await setup();
  for (let i = 0; i < 120; i++) await edit(run, `word-${i}`, "뜻");
  await choose(run, "on");
  await fire(run);
  assert.deepEqual(posts(run).map(post => post.body.items.length), [50, 50, 20]);
  assert.deepEqual(sharing(store).pending, []);
});

test("batches stay well under 16 KB in UTF-8 bytes", async () => {
  const { store, run } = await setup();
  for (let i = 0; i < 40; i++) await edit(run, `${"가".repeat(190)}${i}`, "뜻".repeat(200));
  await choose(run, "on");
  await fire(run);
  const sent = posts(run);
  assert.ok(sent.length > 1);
  assert.ok(sent.every(post => post.bytes <= 12 * 1024));
  assert.equal(new Set(sent.flatMap(words)).size, 40);
  assert.deepEqual(sharing(store).pending, []);
});

test("a rejected item is not sent again", async () => {
  const { store, run } = await setup(server(reply(200, { accepted: 1, rejected: ["token"] })));
  await choose(run, "on");
  await edit(run, "course", "과정");
  await edit(run, "token", "토큰");
  await fire(run);
  await fire(run);
  assert.equal(posts(run).length, 1);
  assert.deepEqual(sharing(store).pending, []);
});

for (const [status, headers, hours] of [[403, {}, 1], [429, { "Retry-After": "7200" }, 2], [500, {}, 1], [503, {}, 1]]) {
  test(`${status} keeps the words and waits before asking again`, async () => {
    const { store, run } = await setup(server(reply(status, { error: "X" }, headers)));
    await choose(run, "on");
    await edit(run, "course", "과정");
    const before = Date.now();
    await fire(run);
    const wait = sharing(store).waitUntil - before;
    assert.ok(wait >= hours * HOUR && wait < hours * HOUR + 5000);
    assert.deepEqual(copy(store.alarms.get("dictionary-share")), { when: sharing(store).waitUntil });
    for (const name of ["dictionary-share", "dictionary-check"]) await fire(run, name);
    run.listeners.online();
    run.listeners.startup();
    await idle(run);
    assert.equal(posts(run).length, 1);
    sharing(store).waitUntil = Date.now() - 1;
    run.respond(server());
    await fire(run, "dictionary-check");
    assert.equal(posts(run).length, 2);
    assert.deepEqual(sharing(store).pending, []);
  });
}

for (const status of [400, 413]) {
  test(`${status} splits the batch, sets the refused word aside and sends the others`, async () => {
    const refuseToken = (url, options) => JSON.parse(options.body).items.some(item => item.word === "token") ? reply(status)() : accept(url, options);
    const { store, run } = await setup(server(refuseToken));
    for (const word of ["course", "token", "prompt"]) await edit(run, word, "뜻");
    await choose(run, "on");
    await fire(run);
    const count = posts(run).length;
    assert.deepEqual(sharing(store).pending.map(entry => [entry.word, entry.held]), [["token", true]]);
    await fire(run);
    run.listeners.online();
    await idle(run);
    assert.equal(posts(run).length, count);
    run.respond(server());
    await edit(run, "token", "토큰");
    await fire(run);
    assert.deepEqual(sharing(store).pending, []);
  });

  test(`${status} on every request stops after three words and waits`, async () => {
    const { store, run } = await setup(server(reply(status)));
    for (let i = 0; i < 100; i++) await edit(run, `word-${i}`, "뜻");
    await choose(run, "on");
    await fire(run);
    const count = posts(run).length;
    assert.ok(count < 30, `${count} requests`);
    assert.equal(sharing(store).pending.length, 100);
    assert.equal(sharing(store).pending.filter(entry => entry.held).length, 3);
    assert.ok(sharing(store).waitUntil > Date.now());
    await fire(run);
    assert.equal(posts(run).length, count);
  });
}

test("turning it off deletes, waits for the network, and a new agreement uses a new client ID", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  await fire(run);
  const first = posts(run)[0].body.clientId;
  await edit(run, "token", "토큰");
  run.respond(server(down));
  assert.equal((await choose(run, "off")).sharing, "off");
  await idle(run);
  assert.deepEqual(sharing(store).pending, []);
  assert.equal(sharing(store).clientId, null);
  assert.deepEqual(sharing(store).forget, [first]);
  await edit(run, "prompt", "지시문");
  await choose(run, "on");
  const second = sharing(store).clientId;
  assert.notEqual(second, first);
  const restarted = worker(store, server());
  restarted.listeners.online();
  await idle(restarted);
  const sent = posts(restarted);
  assert.deepEqual([sent[0].path, sent[0].body], ["/suggestions/forget", { clientId: first }]);
  assert.equal(sent[1].body.clientId, second);
  assert.deepEqual(words(sent[1]), ["course", "token", "prompt"]);
  assert.deepEqual(sharing(store).forget, []);
});

test("turning it off during a request asks to delete after that request", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  await edit(run, "course", "과정");
  let release;
  run.respond(server((url, options) => url.endsWith("/forget") ? accept(url, options)
    : new Promise(resolve => { release = () => resolve(accept(url, options)); })));
  run.fire("dictionary-share");
  await settle();
  await choose(run, "off");
  await settle();
  assert.equal(posts(run).length, 1);
  release();
  await idle(run);
  assert.deepEqual(posts(run).map(post => post.path), ["/suggestions", "/suggestions/forget"]);
  assert.deepEqual(sharing(store).forget, []);
});

test("turning it off before anything was sent needs no delete request", async () => {
  const { run } = await setup();
  await choose(run, "on");
  await choose(run, "off");
  await idle(run);
  assert.deepEqual(posts(run), []);
});

test("a hanging request never delays editing", async () => {
  const { run } = await setup(server(() => new Promise(() => {})));
  await choose(run, "on");
  await edit(run, "course", "과정");
  run.fire("dictionary-share");
  await settle();
  const answer = await edit(run, "token", "토큰");
  assert.equal(answer.ok, true);
});

test("a Udemy page can neither see nor change the choice", async () => {
  const { store, run } = await setup();
  await choose(run, "on");
  const before = JSON.stringify(sharing(store));
  for (const choice of ["on", "off"]) {
    assert.deepEqual(await run.send("sharing", { choice }, PAGE), { ok: false, error: "FORBIDDEN" });
  }
  const read = await run.send("read", {}, PAGE);
  assert.deepEqual(Object.keys(read).sort(), ["ok", "revision", "terms"]);
  assert.equal(JSON.stringify(sharing(store)), before);
  assert.equal((await run.send("sharing", { choice: "maybe" })).error, "INVALID_CHOICE");
});
