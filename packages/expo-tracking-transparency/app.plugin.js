'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} = require('expo/config-plugins');
const pkg = require('./package.json');

const TRACKING_USAGE =
  'Allow $(PRODUCT_NAME) to collect app-related data that can be used for tracking you or your device.';
const TRACKING_REASON_KEY = 'expo_tracking_reason';

function upsertHarmonyPermission(requests, entry) {
  const existing = requests.find((item) => item.name === entry.name);
  if (!existing) {
    requests.push(entry);
    return;
  }
  if (entry.reason && !existing.reason) {
    existing.reason = entry.reason;
  }
  if (entry.usedScene && !existing.usedScene) {
    existing.usedScene = entry.usedScene;
  }
}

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
  const userTrackingPermission = props?.userTrackingPermission;
  if (userTrackingPermission === false) {
    return config;
  }
  const appName = config.name || 'App';
  const reasonText = (userTrackingPermission || TRACKING_USAGE).replace(
    '$(PRODUCT_NAME)',
    appName
  );
  config = withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities = (moduleConfig.abilities ??= []);
    const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName = entryAbility?.name ?? mainElement;
    const requests = (moduleConfig.requestPermissions ??= []);
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.APP_TRACKING_CONSENT',
      reason: `$string:${TRACKING_REASON_KEY}`,
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    return modConfig;
  });
  return withDangerousMod(config, [
    'harmony',
    async (modConfig) => {
      await upsertHarmonyStringResourcesAsync(modConfig.modRequest.platformProjectRoot, [
        { name: TRACKING_REASON_KEY, value: reasonText },
      ]);
      return modConfig;
    },
  ]);
}

module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
