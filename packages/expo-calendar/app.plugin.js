'use strict';
const {
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
const pkg = require('./package.json');

const READ_CALENDAR_REASON_KEY = 'expo_read_calendar';
const WRITE_CALENDAR_REASON_KEY = 'expo_write_calendar';
const DEFAULT_CALENDAR_USAGE = 'Allow $(PRODUCT_NAME) to access your calendars';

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
  const { calendarPermission, writeOnlyCalendarPermission, writeOnlyAccess } = props ?? {};
  const shouldAddHarmonyCalendarPermissions = writeOnlyAccess
    ? writeOnlyCalendarPermission !== false
    : calendarPermission !== false;
  if (shouldAddHarmonyCalendarPermissions) {
    const appName = config.name || 'App';
    const rawReason = writeOnlyAccess
      ? typeof writeOnlyCalendarPermission === 'string' && writeOnlyCalendarPermission.trim()
        ? writeOnlyCalendarPermission
        : DEFAULT_CALENDAR_USAGE
      : typeof calendarPermission === 'string' && calendarPermission.trim()
        ? calendarPermission
        : DEFAULT_CALENDAR_USAGE;
    const reasonText = rawReason.replace(/\$\(PRODUCT_NAME\)/g, appName);

    config = withHarmonyModuleJson5(config, (config) => {
      const moduleConfig = (config.modResults.module ??= {});
      const abilities = (moduleConfig.abilities ??= []);
      const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
      const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
      const abilityName = entryAbility?.name ?? mainElement;
      const requests = (moduleConfig.requestPermissions ??= []);
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.READ_CALENDAR',
        reason: `$string:${READ_CALENDAR_REASON_KEY}`,
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.WRITE_CALENDAR',
        reason: `$string:${WRITE_CALENDAR_REASON_KEY}`,
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
      return config;
    });
    config = withDangerousMod(config, [
      'harmony',
      async (modConfig) => {
        await upsertHarmonyStringResourcesAsync(modConfig.modRequest.platformProjectRoot, [
          { name: READ_CALENDAR_REASON_KEY, value: reasonText },
          { name: WRITE_CALENDAR_REASON_KEY, value: reasonText },
        ]);
        return modConfig;
      },
    ]);
  }
  return config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
