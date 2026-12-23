// Builds both release ZIPs with tools/build-release.py and reads them back.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const manifest = require("../manifest.json");

// Reads the central directory of a ZIP written without ZIP64 or comments.
function unzip(file) {
  const data = fs.readFileSync(file);
  const end = data.length - 22;
  assert.equal(data.readUInt32LE(end), 0x06054b50);
  const files = new Map();
  let at = data.readUInt32LE(end + 16);
  for (let i = 0; i < data.readUInt16LE(end + 10); i++) {
    const method = data.readUInt16LE(at + 10);
    const size = data.readUInt32LE(at + 20);
    const nameLength = data.readUInt16LE(at + 28);
    const local = data.readUInt32LE(at + 42);
    const name = data.toString("utf8", at + 46, at + 46 + nameLength);
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const body = data.subarray(start, start + size);
    files.set(name, method === 8 ? zlib.inflateRawSync(body) : body);
    at += 46 + nameLength + data.readUInt16LE(at + 30) + data.readUInt16LE(at + 32);
  }
  return files;
}

test("the store ZIP differs from the development ZIP only by the manifest key", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "release-"));
  try {
    execFileSync(process.env.PYTHON || "python", [path.join(ROOT, "tools", "build-release.py"), out]);
    const base = path.join(out, `korean-translator-for-udemy-${manifest.version}`);
    const development = unzip(`${base}.zip`);
    const store = unzip(`${base}-store.zip`);
    assert.ok(store.has("manifest.json"));
    assert.deepEqual([...store.keys()], [...development.keys()]);
    for (const [name, content] of store) {
      if (name !== "manifest.json") assert.ok(content.equals(development.get(name)), name);
    }
    const { key, ...rest } = JSON.parse(development.get("manifest.json"));
    assert.ok(key);
    assert.deepEqual(JSON.parse(store.get("manifest.json")), rest);
    assert.equal(manifest.key, key);
    for (const file of workerImports()) assert.ok(store.has(file), file);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test("the manifest description fits the store summary", () => {
  assert.ok(manifest.description.length <= 132);
});

// Every file the service worker imports must be in the package.
function workerImports() {
  const source = fs.readFileSync(path.join(ROOT, manifest.background.service_worker), "utf8");
  return [...source.match(/importScripts\(([^)]*)\)/)[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
}
