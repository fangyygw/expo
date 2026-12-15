import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { selectLibraries } from './HarmonyBuildPackages';

const root = path.resolve('example workspace');
function library(dir: string, packageName: string, ohPackageName: string) {
  return { packageName, ohPackageName, harPath: path.join(root, dir, 'harmony/library.har') };
}
const gl = library('packages/expo-gl', 'expo-gl', '@expo-rnoh/expo-gl');
const ui = library('packages/expo-ui', '@expo/ui', '@expo-rnoh/ui');
const probe = library('apps/expo-example/modules/probe', 'probe', '@expo-rnoh/probe');
const outside = library('packages-other/foo', 'foo', '@expo-rnoh/foo');
const graph = [gl, ui, probe, outside];

describe('harmony-build-packages', () => {
  it('includes only SDK packages by default and for all', () => {
    assert.deepEqual(selectLibraries(root, graph, []), [gl, ui]);
    assert.deepEqual(selectLibraries(root, graph, ['all']), [gl, ui]);
  });

  it('resolves public imports, directory names and published names without duplicates', () => {
    assert.deepEqual(
      selectLibraries(root, graph, ['expo-ui', '@expo/ui', '@expo-rnoh/ui', 'expo-gl']),
      [ui, gl]
    );
    assert.deepEqual(selectLibraries(root, graph, ['@expo-rnoh/expo-gl']), [gl]);
  });

  it('rejects the whole selection for an unknown name, empty token or example probe', () => {
    for (const name of ['missing', 'probe', '', 'all', '../expo-gl']) {
      assert.throws(() => selectLibraries(root, graph, ['expo-gl', name]), /--list/);
    }
    assert.throws(() => selectLibraries(root, [probe], []), /No HarmonyOS SDK libraries/);
  });
});
