const assert = require('node:assert/strict');

function validateReport(report, expected) {
  assert.ok(report && typeof report === 'object', 'Expected a HarmonyOS test report object');
  const { rows, inventory, ui } = report;
  assert.ok(Number.isInteger(expected) && expected > 0, 'Expected a positive assertion count');
  assert.ok(Array.isArray(rows), 'Expected an array of native test results');
  assert.equal(rows.length, expected, 'Incomplete HarmonyOS assertions');
  const ids = new Set();
  for (const row of rows) {
    assert.ok(row && row.module && row.id, 'Missing module or test ID');
    const id = row.module + '/' + row.id;
    assert.ok(!ids.has(id), 'Duplicate test ' + id);
    ids.add(id);
    assert.equal(row.status, 'PASS', id);
  }
  if (inventory) {
    assert.ok(Array.isArray(inventory.missing), 'Expected inventory.missing array');
    assert.ok(Array.isArray(inventory.unloaded), 'Expected inventory.unloaded array');
    assert.deepEqual(inventory.missing, []);
    assert.deepEqual(inventory.unloaded, []);
    assert.ok(Number.isInteger(inventory.declared), 'Expected integer inventory.declared');
    assert.ok(Number.isInteger(inventory.found), 'Expected integer inventory.found');
    assert.equal(inventory.declared, inventory.found);
  }
  if (ui) {
    assert.ok(Number.isInteger(ui.homeCount), 'Expected integer ui.homeCount');
    assert.ok(Number.isInteger(report.modules), 'Expected integer report.modules');
    assert.equal(ui.homeCount, report.modules);
  }
  return ids.size;
}
// hilog is a ring buffer. Accumulate just the verification markers as they
// arrive, retaining exact line boundaries so duplicate assertions still fail.
function createRunCollector(session) {
  if (!session || /\s/.test(session)) throw new Error('Expected a verification session ID');
  const beginMarker = /(?:^|\s)EXPO_CHECK_BEGIN \S+ \d+(?:\s|$)/;
  const sessionBegin = new RegExp(
    '(?:^|\\s)EXPO_CHECK_BEGIN ' + session.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\d+(?:\\s|$)'
  );
  let processId;
  let saved = [];
  return (pid, text) => {
    if (pid !== processId) {
      saved = [];
      processId = pid;
    }
    const lines = String(text ?? '')
      .split(/\r?\n/)
      .filter((line) => /(?:^|\s)EXPO_(CHECK(?:_BEGIN|_END)?|EXPORT_(?:TOTAL|IMPORT|MISSING)) /.test(line));
    const boundary = lines.findLastIndex((line) => beginMarker.test(line));
    if (boundary >= 0) {
      saved = sessionBegin.test(lines[boundary]) ? lines.slice(boundary) : [];
    } else if (saved.length && lines.length) {
      // Find the longest suffix of `saved` that matches a prefix of `lines` so
      // duplicate marker lines are preserved while ring-buffer rollover stays exact.
      let overlap = 0;
      const maxOverlap = Math.min(saved.length, lines.length);
      for (let len = maxOverlap; len >= 1; len--) {
        let matched = true;
        const startIdx = saved.length - len;
        for (let i = 0; i < len; i++) {
          if (saved[startIdx + i] !== lines[i]) {
            matched = false;
            break;
          }
        }
        if (matched) {
          overlap = len;
          break;
        }
      }
      // If even the last captured line rolled out, reject the run. A new
      // session could have started in the gap.
      if (overlap === 0) throw new Error('Lost verification log continuity');
      saved.push(...lines.slice(overlap));
    }
    return saved.join('\n');
  };
}
function parseRun(log, session) {
  if (!session || /\s/.test(session)) throw new Error('Expected a verification session ID');
  const escaped = session.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const beginRe = new RegExp('(?:^|\\s)EXPO_CHECK_BEGIN ' + escaped + ' (\\d+)(?:\\s|$)', 'g');
  let lastMatch = null;
  for (const m of String(log ?? '').matchAll(beginRe)) {
    lastMatch = m;
  }
  if (!lastMatch) return null;
  const expected = Number(lastMatch[1]);
  const afterBegin = String(log).slice(lastMatch.index + lastMatch[0].length);
  const nextBegin = afterBegin.search(/(?:^|\s)EXPO_CHECK_BEGIN \S+ \d+(?:\s|$)/);
  const body = nextBegin >= 0 ? afterBegin.slice(0, nextBegin) : afterBegin;
  const end = body.match(/EXPO_CHECK_END (\d+)/);
  if (!end) return null;
  assert.equal(Number(end[1]), expected, 'Incomplete HarmonyOS test run');
  const rows = Array.from(
    body.slice(0, end.index).matchAll(/EXPO_CHECK (PASS|FAIL|BLOCKED) ([\w@/-]+) \/ ([\w-]+)/g),
    ([, status, module, id]) => ({ module, id, status })
  );
  validateReport({ rows }, expected);
  return { session, rows };
}
module.exports = { validateReport, parseRun, createRunCollector };
