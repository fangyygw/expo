import { fs, vol } from 'memfs';
import path from 'path';

import { ExpoModuleConfig } from '../../ExpoModuleConfig';
import { generateHarmonyProviderAsync, resolveModuleAsync } from '../harmony';

jest.mock('fs/promises');

afterEach(() => vol.reset());

function fixture(flat: boolean) {
  const dir = path.resolve('/project/custom/sensor');
  const project = path.join(dir, 'harmony');
  const root = flat ? project : path.join(project, 'library');
  const revision = {
    name: 'sensor',
    path: dir,
    version: '1.0.0',
    config: new ExpoModuleConfig({
      platforms: ['harmony'],
      harmony: {
        modules: ['SensorModule'],
        sources: ['SensorView'],
        views: { Sensor: 'SensorView' },
      },
    }),
  };
  vol.fromJSON({
    [path.join(dir, 'package.json')]: '{"name":"sensor","private":true}',
    [path.join(root, 'oh-package.json5')]: '{"name":"@local/sensor","version":"1.0.0"}',
    [path.join(root, 'src/main/module.json5')]: '{"module":{"type":"har","name":"sensor"}}',
    [path.join(root, 'src/main/ets/SensorModule.ets')]: '',
    [path.join(root, 'src/main/ets/SensorView.ets')]: '',
  });
  return { root, project, revision };
}

it.each([true, false])(
  'resolves source and view without building a HAR (flat=%s)',
  async (flat) => {
    const { root, project, revision } = fixture(flat);
    const mod = await resolveModuleAsync('sensor', revision);
    expect(mod?.sourceDir).toBe(path.join(root, 'src/main/ets'));
    expect(mod?.sourceModule).toEqual(flat ? { root, name: 'sensor' } : undefined);
    expect(mod?.harPath).toBe(
      path.join(project, flat ? 'build/default/outputs/default/sensor.har' : 'library.har')
    );
    const provider = path.resolve('/host/ExpoModulesProvider.ets');
    await generateHarmonyProviderAsync(
      [
        {
          ...mod!,
          packageName: 'expo-modules-core',
          ohPackageName: '@expo-rnoh/expo-modules-core',
          modules: [],
          views: {},
        },
        mod!,
      ],
      provider
    );
    expect(fs.readFileSync(provider, 'utf8')).toContain(
      "import { SensorModule } from '@local/sensor'"
    );
    expect(fs.readFileSync(path.resolve('/host/ExpoContent.ets'), 'utf8')).toContain(
      "import { SensorView } from '@local/sensor'"
    );
  }
);

it.each([
  { name: '../sensor', type: 'har' },
  { name: 'sensor', type: 'entry' },
])('rejects invalid source module metadata %j', async (module) => {
  const { root, revision } = fixture(true);
  fs.writeFileSync(path.join(root, 'src/main/module.json5'), JSON.stringify({ module }));
  await expect(resolveModuleAsync('sensor', revision)).rejects.toThrow(
    'Invalid Harmony source module'
  );
});

it('reports a missing source instead of falling back to a stale archive', async () => {
  const { root, revision } = fixture(true);
  fs.unlinkSync(path.join(root, 'src/main/ets/SensorView.ets'));
  fs.writeFileSync(path.join(root, 'library.har'), 'old');
  await expect(resolveModuleAsync('sensor', revision)).rejects.toThrow('SensorView.ets');
});
