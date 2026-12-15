const assert = require('node:assert/strict');

function validateReport(report, expected) {
  const { rows, inventory, ui } = report;
  assert.ok(Number.isInteger(expected) && expected > 0, 'Expected a positive assertion count');
  assert.ok(Array.isArray(rows), 'Expected an array of native test results');
  assert.equal(rows.length, expected, 'Incomplete HarmonyOS assertions');
  const ids = new Set();
  for (const row of rows) {
    assert.ok(row.module && row.id, 'Missing module or test ID');
    const id = row.module + '/' + row.id;
    assert.ok(!ids.has(id), 'Duplicate test ' + id);
    ids.add(id);
    assert.equal(row.status, 'PASS', id);
  }
  if (inventory) {
    assert.deepEqual(inventory.missing, []);
    assert.deepEqual(inventory.unloaded, []);
    assert.equal(inventory.declared, inventory.found);
  }
  if (ui) assert.equal(ui.homeCount, report.modules);
  return ids.size;
}
// hilog is a ring buffer. Accumulate just the verification markers as they
// arrive, retaining exact line boundaries so duplicate assertions still fail.
function createRunCollector(session) {
  if (!session || /\s/.test(session)) throw new Error('Expected a verification session ID');
  const start = 'EXPO_CHECK_BEGIN ' + session + ' ';
  let processId;
  let saved = [];
  return (pid, text) => {
    if (pid !== processId) {
      saved = [];
      processId = pid;
    }
    const lines = text
      .split(/\r?\n/)
      .filter((line) => /EXPO_(CHECK(?:_BEGIN|_END)?|EXPORT_(?:TOTAL|IMPORT|MISSING)) /.test(line));
    const boundary = lines.findLastIndex((line) => line.includes('EXPO_CHECK_BEGIN '));
    if (boundary >= 0) {
      saved = lines[boundary].includes(start) ? lines.slice(boundary) : [];
    } else if (saved.length && lines.length) {
      const previous = lines.lastIndexOf(saved[saved.length - 1]);
      // If even the last captured line rolled out, reject the run. A new
      // session could have started in the gap.
      if (previous < 0) throw new Error('Lost verification log continuity');
      saved.push(...lines.slice(previous + 1));
    }
    return saved.join('\n');
  };
}
function parseRun(log, session) {
  if (!session || /\s/.test(session)) throw new Error('Expected a verification session ID');
  const token = 'EXPO_CHECK_BEGIN ' + session + ' ';
  const start = log.lastIndexOf(token);
  if (start < 0) return null;
  const body = log.slice(start + token.length).split('EXPO_CHECK_BEGIN ')[0];
  const end = body.match(/EXPO_CHECK_END (\d+)/);
  if (!end) return null;
  const expected = Number(body.split(/\s+/)[0]);
  assert.equal(Number(end[1]), expected, 'Incomplete HarmonyOS test run');
  const rows = Array.from(
    body.slice(0, end.index).matchAll(/EXPO_CHECK (PASS|FAIL|BLOCKED) ([\w@/-]+) \/ ([\w-]+)/g),
    ([, status, module, id]) => ({ module, id, status })
  );
  validateReport({ rows }, expected);
  return { session, rows };
}
module.exports = { validateReport, parseRun, createRunCollector };
