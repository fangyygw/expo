const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');
const {
  createHarmonyResolver,
} = require('../../packages/@expo/metro-config/build/harmonyResolver');

const app = path.resolve(__dirname, '../../apps/expo-example');
const screens = path.dirname(
  require.resolve('@react-native-ohos/react-native-screens/package.json', { paths: [app] })
);
const original = path.dirname(
  require.resolve('react-native-screens/package.json', { paths: [app] })
);
const fallback = { type: 'empty' };
const resolve = createHarmonyResolver(app, () => fallback);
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
