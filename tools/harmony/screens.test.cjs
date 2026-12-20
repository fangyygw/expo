const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const {
  createHarmonyResolver,
} = require('../../packages/@expo/metro-config/build/harmonyResolver');

const fixture = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'expo-harmony-screens-')));
const screens = path.join(fixture, 'node_modules/@react-native-ohos/react-native-screens');
const original = path.join(fixture, 'node_modules/react-native-screens');
fs.mkdirSync(path.join(screens, 'src/specs'), { recursive: true });
fs.mkdirSync(path.join(original, 'src/components'), { recursive: true });
fs.writeFileSync(
  path.join(screens, 'package.json'),
  JSON.stringify({ name: '@react-native-ohos/react-native-screens', version: '4.9.1' })
);
fs.writeFileSync(
  path.join(original, 'package.json'),
  JSON.stringify({ name: 'react-native-screens', version: '4.26.2' })
);
process.on('exit', () => fs.rmSync(fixture, { recursive: true, force: true }));

const fallback = { type: 'empty' };
const resolve = createHarmonyResolver(fixture, () => fallback);
function from(root, file) {
  return { originModulePath: path.join(root, 'src', file) };
}

test('the two Screens packages register only one content wrapper on HarmonyOS', () => {
  const spec = '../specs/ScreenContentWrapperNativeComponent';
  const a = resolve(from(screens, 'components/ScreenContentWrapper.tsx'), spec, 'harmony');
  const b = resolve(
    from(original, 'components/ScreenContentWrapper.tsx'),
    '../fabric/ScreenContentWrapperNativeComponent',
    'harmony'
  );
  assert.deepEqual(a, b);
  assert.equal(a.filePath, path.join(screens, 'src/specs/ScreenContentWrapperNativeComponent.ts'));
  assert.equal(
    resolve(from(original, 'components/ScreenContentWrapper.tsx'), spec, 'android'),
    fallback
  );
});

test('relative utils resolves consistently for both components and preserves native booleans', () => {
  const screen = from(screens, 'components/Screen.tsx');
  const header = from(screens, 'components/ScreenStackHeaderConfig.tsx');
  const binding = resolve(screen, '../utils', 'harmony');
  assert.deepEqual(binding, resolve(header, '../utils', 'harmony'));
  const utils = require(binding.filePath);
  for (const value of [undefined, true, false])
    assert.equal(utils.parseBooleanToOptionalBooleanNativeProp(value), value);
  assert.equal(utils.isHeaderBarButtonsAvailableForCurrentPlatform, false);
  assert.equal(resolve(screen, '../utils', 'ios'), fallback);
  assert.equal(resolve(from(original, 'components/Screen.tsx'), '../utils', 'harmony'), fallback);
  assert.equal(
    resolve(from(screens, 'gesture-handler/ScreenGestureDetector.tsx'), '../utils', 'harmony'),
    fallback
  );
});
