const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { EventEmitter } = require('node:events');
const { randomUUID } = require('node:crypto');
function compile(name, services, globals = {}) {
  const file = path.join(
    __dirname,
    '../../packages/expo-file-system/overlay/src/internal',
    name + '.ts'
  );
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function('exports', 'require', ...Object.keys(globals), code)(
    exports,
    (key) => {
      assert.ok(Object.hasOwn(services, key));
      return services[key];
    },
    ...Object.values(globals)
  );
  return exports;
}
const range = compile('HarmonyRange', {});
function setup(replies) {
  const calls = [],
    values = new Map();
  class XHR {
    headers = {};
    open() {}
    abort() {
      this.onabort();
    }
    setRequestHeader(key, value) {
      this.headers[key] = value;
    }
    send() {
      calls.push(this.headers);
      this.reply = replies.shift();
      if (!this.reply) throw new Error('Unexpected request');
      this.status = this.reply[0];
      this.response = Uint8Array.from(this.reply[1]).buffer;
      queueMicrotask(() => this.onload());
    }
    getAllResponseHeaders() {
      return this.reply[2] || '';
    }
  }
  const { makeTransfers } = compile(
    'HarmonyTransfers',
    {
      './HarmonyRange': range,
      '../pathUtilities': {},
      'expo-modules-core': {
        EventEmitter,
        uuid: {
          v4: randomUUID,
          v5: (input, ns) => {
            const hash = require('node:crypto')
              .createHash('sha1')
              .update(ns + input)
              .digest('hex');
            return hash.slice(0, 8) + '-' + hash.slice(8, 12) + '-5abc-bcde-' + hash.slice(20, 32);
          },
        },
      },
    },
    { XMLHttpRequest: XHR }
  );
  const transfers = makeTransfers({
    isDirectory: () => false,
    exists: (key) => values.has(key),
    size: (key) => values.get(key).length,
    write(key, data, append) {
      values.set(key, [...(append ? values.get(key) : []), ...data]);
    },
    remove: (key) => values.delete(key),
    move(from, to) {
      values.set(to, values.get(from));
      values.delete(from);
    },
  });
  return { task: () => new transfers.FileSystemDownloadTask(), calls, values };
}
const first = [206, [1, 2], 'ETag: "v1"\r\nContent-Range: bytes 0-1/4'];
const second = [206, [3, 4], 'ETag: "v1"\r\nContent-Range: bytes 2-3/4'];
const destination = { uri: 'file:///cache/fixture' };
const url = 'https://example.invalid/fixture';
test('restart with a new task only requests the missing bytes', async () => {
  const { task, calls, values } = setup([first, second]);
  let state;
  const a = task();
  a.on('progress', (p) => {
    assert.equal(p.bytesWritten, 2);
    state = a.pause().resumeData;
  });
  assert.equal(await a.start(url, destination), null);
  a.release();
  assert.equal(values.size, 1);
  assert.equal(await task().resume(url, destination, state, {}), destination.uri);
  assert.ok(calls[1].Range.startsWith('bytes=2-'));
  assert.equal(calls[1]['If-Range'], '"v1"');
  assert.deepEqual(values.get(destination.uri), [1, 2, 3, 4]);
  assert.equal(values.size, 1);
});
test('changed validators never concatenate two representations', async () => {
  const { task, values } = setup([
    first,
    [206, [5, 6], 'ETag: "v2"\r\nContent-Range: bytes 2-3/4'],
  ]);
  await assert.rejects(task().start(url, destination), /Inconsistent/);
  assert.equal(values.size, 0);
});
test('a complete response on If-Range replaces the partial file', async () => {
  const { task, values } = setup([first, [200, [4, 3, 2, 1], 'content-length: 4']]);
  await task().start(url, destination);
  assert.deepEqual(values.get(destination.uri), [4, 3, 2, 1]);
});
test('cancellation removes the staging file and never publishes the target', async () => {
  const { task, values } = setup([first]);
  const a = task();
  a.on('progress', () => a.cancel());
  await assert.rejects(a.start(url, destination), { name: 'AbortError' });
  assert.equal(values.size, 0);
});
test('malformed checkpoints and truncated bodies are rejected', () => {
  assert.throws(() => range.parseCheckpoint('{"version":2,"id":"../demo","offset":0}'));
  assert.throws(() => range.inspectRange(200, { 'content-length': '20' }, 4, { offset: 0 }));
});

test('a checkpoint cannot reuse bytes from a different URL or destination', async () => {
  const { task, calls, values } = setup([first, second]);
  const a = task();
  let state;
  a.on('progress', () => {
    state = a.pause().resumeData;
  });
  await a.start(url, destination);
  assert.ok(!state.includes('fixture'));
  await assert.rejects(
    task().resume(url + '?different', destination, state, {}),
    /another resource/
  );
  await assert.rejects(
    task().resume(url, { uri: destination.uri + '.other' }, state, {}),
    /another resource/
  );
  assert.equal(calls.length, 1);
  assert.equal(values.size, 1);
  await task().resume(url, destination, state, {});
  assert.deepEqual(values.get(destination.uri), [1, 2, 3, 4]);
});
