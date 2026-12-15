const assert = require('node:assert/strict');
const { test } = require('node:test');
const { inspect } = require('./audit-components.cjs');

const router = '/packages/expo-router/build/native-tabs/NativeTabsView.js';
const control = '/packages/expo-ui/src/community/picker/Picker.tsx';
const host = '/packages/expo-ui/src/swift-ui/Host/index.tsx';

function fixture(files = {}) {
  const inputs = { [router]: 'export {}', [control]: 'export {}', ...files };
  return { sources: Object.keys(inputs), sourcesContent: Object.values(inputs) };
}

test('separates early platform failures, degraded actions and HTML controls', () => {
  const map = fixture({
    [router]: 'function NativeTabsView() { throw new Error("unsupported platform"); }',
    [control]: `export function Picker() {
      console.warn("actions won't fire on this platform");
      return <select />;
    }`,
  });
  assert.deepEqual(
    inspect(map, {}).map((item) => [item.line, item.reason]),
    [
      [1, 'unconditional platform error'],
      [2, 'declared behavior is disabled'],
      [3, 'browser element <select>'],
    ]
  );
});

test('ignores comments, conditional validation and unrelated platform exports', () => {
  const map = fixture({
    [router]: 'function check(ok) { if (!ok) { throw Error("unsupported platform"); } }',
    [control]: '// <input />\nexport const Picker = () => <View />;',
    [host]: "const Host = requireNativeView('ExpoUI', 'HostView');",
  });
  assert.deepEqual(inspect(map, {}), []);
});

test('checks a community dependency against the supplied Harmony registrations', () => {
  const map = fixture({
    [control]: "import { Host } from '../../swift-ui/Host';",
    [host]:
      "// requireNativeView('ExpoUI', 'Other')\nconst Host = requireNativeView<Props>('ExpoUI', 'HostView');",
  });
  assert.deepEqual(inspect(map, {}), [
    {
      file: control.slice('/packages/'.length),
      line: 1,
      reason: 'unregistered view ExpoUI_HostView',
    },
  ]);
  assert.deepEqual(inspect(map, { ExpoUI_HostView: 'HostSurface' }), []);
});

test('an incomplete map cannot pass as a successful scan', () => {
  assert.throws(
    () => inspect({ sources: [router], sourcesContent: ['export {}'] }, {}),
    /Missing Metro/
  );
});
