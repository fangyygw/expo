'use strict';
const {
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
const pkg = require('./package.json');

async function upsertHarmonyStringResourcesAsync(harmonyProjectRoot, entries) {
  const stringJsonPath = path.join(
    harmonyProjectRoot,
    'entry/src/main/resources/base/element/string.json'
  );
  await fs.mkdir(path.dirname(stringJsonPath), { recursive: true });
  let parsed = {};
  try {
    const raw = await fs.readFile(stringJsonPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }
  const list = Array.isArray(parsed.string) ? parsed.string : [];
  for (const entry of entries) {
    const existing = list.find((item) => item.name === entry.name);
    if (existing) {
      existing.value = entry.value;
    } else {
      list.push(entry);
    }
  }
  parsed.string = list;
  await fs.writeFile(stringJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
}

function withHarmony(config, props) {
  const { cameraPermission, microphonePermission } = props ?? {};
  const harmonyPermissions = [];
  const stringEntries = [];
  const appName = config.name || 'App';
  if (cameraPermission !== false) {
    harmonyPermissions.push(['ohos.permission.CAMERA', '$string:expo_camera']);
    if (typeof cameraPermission === 'string') {
      stringEntries.push({
        name: 'expo_camera',
        value: cameraPermission.replace(/\$\(PRODUCT_NAME\)/g, appName),
      });
    }
  }
  if (microphonePermission !== false) {
    harmonyPermissions.push(['ohos.permission.MICROPHONE', '$string:expo_microphone']);
    if (typeof microphonePermission === 'string') {
      stringEntries.push({
        name: 'expo_microphone',
        value: microphonePermission.replace(/\$\(PRODUCT_NAME\)/g, appName),
      });
    }
  }
  if (harmonyPermissions.length > 0) {
    config = withHarmonyModuleJson5(config, (modConfig) => {
      const module = (modConfig.modResults.module ??= {});
      const ability = module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility';
      const permissions = (module.requestPermissions ??= []);
      for (const [name, reason] of harmonyPermissions) {
        const existing = permissions.find((entry) => entry.name === name);
        const entry = existing ?? { name };
        entry.reason ??= reason;
        entry.usedScene ??= { abilities: [ability], when: 'inuse' };
        if (!existing) {
          permissions.push(entry);
        }
      }
      return modConfig;
    });
  }
  if (stringEntries.length > 0) {
    config = withDangerousMod(config, [
      'harmony',
      async (modConfig) => {
        await upsertHarmonyStringResourcesAsync(
          modConfig.modRequest.platformProjectRoot,
          stringEntries
        );
        return modConfig;
      },
    ]);
  }
  return config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
