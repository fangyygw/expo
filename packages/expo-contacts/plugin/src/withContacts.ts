import {
  AndroidConfig,
  ConfigPlugin,
  IOSConfig,
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyModuleJson5,
} from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

const pkg = require('../../package.json');

const CONTACTS_USAGE = 'Allow $(PRODUCT_NAME) to access your contacts';
const READ_CONTACTS_REASON_KEY = 'expo_contacts_read_reason';
const WRITE_CONTACTS_REASON_KEY = 'expo_contacts_write_reason';

export type Props = {
  /**
   * A string to set the `NSContactsUsageDescription` permission message.
   * On HarmonyOS, used as the permission reason string for `READ_CONTACTS` and `WRITE_CONTACTS`,
   * or set to `false` to skip declaring HarmonyOS contacts permissions.
   * @default "Allow $(PRODUCT_NAME) to access your contacts"
   * @platform ios
   */
  contactsPermission?: string | false;
};

type HarmonyPermissionEntry = {
  name: string;
  reason?: string;
  usedScene?: {
    abilities: string[];
    when: 'inuse' | 'always';
  };
};

type HarmonyStringResourceEntry = {
  name: string;
  value: string;
};

function upsertHarmonyPermission(
  requests: HarmonyPermissionEntry[],
  entry: HarmonyPermissionEntry
) {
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

async function upsertHarmonyStringResourcesAsync(
  harmonyProjectRoot: string,
  entries: HarmonyStringResourceEntry[]
) {
  const stringJsonPath = path.join(
    harmonyProjectRoot,
    'entry/src/main/resources/base/element/string.json'
  );
  await fs.mkdir(path.dirname(stringJsonPath), { recursive: true });

  let parsed: { string?: HarmonyStringResourceEntry[] } = {};
  try {
    const raw = await fs.readFile(stringJsonPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (error: any) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }

  const list: HarmonyStringResourceEntry[] = Array.isArray(parsed.string) ? parsed.string : [];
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

const withHarmonyContacts: ConfigPlugin<{ contactsPermission?: string | false }> = (
  config,
  { contactsPermission }
) => {
  if (contactsPermission === false) {
    return config;
  }

  const appName = config.name || 'App';
  const reasonText = (contactsPermission || CONTACTS_USAGE).replace('$(PRODUCT_NAME)', appName);

  config = withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities: Record<string, any>[] = (moduleConfig.abilities ??= []);
    const mainElement: string = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName: string = entryAbility?.name ?? mainElement;
    const requests: HarmonyPermissionEntry[] = (moduleConfig.requestPermissions ??= []);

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

const withContacts: ConfigPlugin<Props | void> = (config, { contactsPermission } = {}) => {
  IOSConfig.Permissions.createPermissionsPlugin({
    NSContactsUsageDescription: CONTACTS_USAGE,
  })(config, {
    NSContactsUsageDescription: contactsPermission,
  });

  config = AndroidConfig.Permissions.withPermissions(config, [
    'android.permission.READ_CONTACTS',
    'android.permission.WRITE_CONTACTS',
  ]);

  return withHarmonyContacts(config, { contactsPermission });
};

export default createRunOncePlugin(withContacts, pkg.name, pkg.version);
