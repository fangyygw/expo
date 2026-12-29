'use strict';
const {
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} = require('expo/config-plugins');
const pkg = require('./package.json');
const fs = require('node:fs/promises');
const path = require('node:path');
const CONTACTS_USAGE = 'Allow $(PRODUCT_NAME) to access your contacts';
const READ_CONTACTS_REASON_KEY = 'expo_contacts_read_reason';
const WRITE_CONTACTS_REASON_KEY = 'expo_contacts_write_reason';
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
const withHarmonyContacts = (config, { contactsPermission }) => {
  if (contactsPermission === false) {
    return config;
  }
  const appName = config.name || 'App';
  const reasonText = (contactsPermission || CONTACTS_USAGE).replace(/\$\(PRODUCT_NAME\)/g, appName);
  config = withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities = (moduleConfig.abilities ??= []);
    const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName = entryAbility?.name ?? mainElement;
    const requests = (moduleConfig.requestPermissions ??= []);
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.READ_CONTACTS',
      reason: `$string:${READ_CONTACTS_REASON_KEY}`,
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.WRITE_CONTACTS',
      reason: `$string:${WRITE_CONTACTS_REASON_KEY}`,
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    return modConfig;
  });
  return withDangerousMod(config, [
    'harmony',
    async (modConfig) => {
      await upsertHarmonyStringResourcesAsync(modConfig.modRequest.platformProjectRoot, [
        { name: READ_CONTACTS_REASON_KEY, value: reasonText },
        { name: WRITE_CONTACTS_REASON_KEY, value: reasonText },
      ]);
      return modConfig;
    },
  ]);
};
function withHarmony(config, props) {
  return withHarmonyContacts(config, props ?? {});
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
