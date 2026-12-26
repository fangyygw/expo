import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withStatusBar from '../../../app.plugin.js';
import {
  HARMONY_ENTRY_ABILITY_PATH,
  setHarmonyStatusBarEntryAbility,
} from '../withStatusBarHarmony';

const DEFAULT_ENTRY_ABILITY = `import { ExpoAbility } from '@expo-rnoh/expo';

export default class EntryAbility extends ExpoAbility {}
`;

const PUSH_ENABLED_ENTRY_ABILITY = `import { AbilityConstant, Want } from '@kit.AbilityKit';
import { ExpoAbility } from '@expo-rnoh/expo';
import { installExpoPush } from '@expo-rnoh/expo-notifications';

export default class EntryAbility extends ExpoAbility {
  private releasePush?: () => void;
  public override onCreate(want: Want, launch: AbilityConstant.LaunchParam): void {
    super.onCreate(want, launch);
    this.releasePush = installExpoPush(this);
  }
}
`;

const CUSTOM_WINDOW_SETUP_ENTRY_ABILITY = `import { window } from '@kit.ArkUI';
import { ExpoAbility } from '@expo-rnoh/expo';

export default class EntryAbility extends ExpoAbility {
  protected override async onWindowSetup(mainWin: window.Window): Promise<void> {
    await super.onWindowSetup(mainWin);
    await mainWin.setWindowKeepScreenOn(true);
  }
}
`;

describe('withStatusBarHarmony', () => {
  describe(setHarmonyStatusBarEntryAbility, () => {
    it('injects hidden and dark style into default empty EntryAbility', () => {
      const result = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        hidden: true,
        style: 'dark',
      });

      expect(result).toContain("import { window } from '@kit.ArkUI';");
      expect(result).toContain(
        'protected override async onWindowSetup(win: window.Window): Promise<void> {'
      );
      expect(result).toContain('await super.onWindowSetup(win);');
      expect(result).toContain("await win.setSpecificSystemBarEnabled('status', false);");
      expect(result).toContain("const statusBarProps: window.SystemBarProperties = {");
      expect(result).toContain("statusBarContentColor: '#000000',");
      expect(result).toContain('await win.setWindowSystemBarProperties(statusBarProps);');
    });

    it('injects light style and hidden=false correctly', () => {
      const result = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        hidden: false,
        style: 'light',
      });

      expect(result).toContain("await win.setSpecificSystemBarEnabled('status', true);");
      expect(result).toContain("statusBarContentColor: '#E5FFFFFF',");
    });

    it('injects style only without calling setSpecificSystemBarEnabled', () => {
      const result = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        style: 'dark',
      });

      expect(result).not.toContain('setSpecificSystemBarEnabled');
      expect(result).toContain("statusBarContentColor: '#000000',");
    });

    it('injects hidden only without calling setWindowSystemBarProperties', () => {
      const result = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        hidden: true,
      });

      expect(result).toContain("await win.setSpecificSystemBarEnabled('status', false);");
      expect(result).not.toContain('setWindowSystemBarProperties');
    });

    it('preserves existing methods in a multi-line EntryAbility', () => {
      const result = setHarmonyStatusBarEntryAbility(PUSH_ENABLED_ENTRY_ABILITY, {
        hidden: true,
        style: 'light',
      });

      expect(result).toContain('installExpoPush(this)');
      expect(result).toContain('protected override async onWindowSetup(win: window.Window)');
      expect(result).toContain("statusBarContentColor: '#E5FFFFFF',");
    });

    it('injects into existing onWindowSetup without duplicating import or method', () => {
      const result = setHarmonyStatusBarEntryAbility(CUSTOM_WINDOW_SETUP_ENTRY_ABILITY, {
        hidden: true,
        style: 'dark',
      });

      expect(result.match(/import \{ window \} from '@kit\.ArkUI';/g)).toHaveLength(1);
      expect(result.match(/onWindowSetup\(/g)).toHaveLength(2); // declaration + super call
      expect(result).toContain("await mainWin.setSpecificSystemBarEnabled('status', false);");
      expect(result).toContain('await mainWin.setWindowKeepScreenOn(true);');
      expect(result.indexOf('super.onWindowSetup(mainWin)')).toBeLessThan(
        result.indexOf("setSpecificSystemBarEnabled('status', false)")
      );
    });

    it('is idempotent and updates generated block when props change', () => {
      const first = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        hidden: true,
        style: 'dark',
      });
      const second = setHarmonyStatusBarEntryAbility(first, {
        hidden: true,
        style: 'dark',
      });
      expect(second).toBe(first);

      const updated = setHarmonyStatusBarEntryAbility(first, {
        hidden: false,
        style: 'light',
      });
      expect(updated.match(/@generated begin expo-status-bar/g)).toHaveLength(1);
      expect(updated).not.toContain('#000000');
      expect(updated).toContain("await win.setSpecificSystemBarEnabled('status', true);");
      expect(updated).toContain("statusBarContentColor: '#E5FFFFFF',");
    });

    it('removes generated block when props become empty', () => {
      const injected = setHarmonyStatusBarEntryAbility(DEFAULT_ENTRY_ABILITY, {
        hidden: true,
        style: 'dark',
      });
      const cleared = setHarmonyStatusBarEntryAbility(injected, {});

      expect(cleared).not.toContain('@generated begin expo-status-bar');
      expect(cleared).not.toContain('setSpecificSystemBarEnabled');
      expect(cleared).not.toContain('setWindowSystemBarProperties');
    });
  });

  describe('compileModsAsync integration', () => {
    let tempRoot: string;

    beforeEach(async () => {
      tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-status-bar-harmony-test-'));
    });

    afterEach(async () => {
      await fs.rm(tempRoot, { recursive: true, force: true });
    });

    it('patches EntryAbility.ets on disk during Harmony prebuild', async () => {
      const harmonyRoot = path.join(tempRoot, 'harmony');
      const entryAbilityPath = path.join(harmonyRoot, HARMONY_ENTRY_ABILITY_PATH);
      await fs.mkdir(path.dirname(entryAbilityPath), { recursive: true });
      await fs.writeFile(entryAbilityPath, DEFAULT_ENTRY_ABILITY, 'utf8');

      const config = withStatusBar(
        { name: 'test-app', slug: 'test-app' },
        { hidden: true, style: 'dark' }
      );

      await compileModsAsync(config, {
        projectRoot: tempRoot,
        harmonyProjectRoot: harmonyRoot,
        platforms: ['harmony'],
      });

      const patched = await fs.readFile(entryAbilityPath, 'utf8');
      expect(patched).toContain("import { window } from '@kit.ArkUI';");
      expect(patched).toContain("await win.setSpecificSystemBarEnabled('status', false);");
      expect(patched).toContain("statusBarContentColor: '#000000',");
    });

    it('silently skips when EntryAbility.ets does not exist', async () => {
      const harmonyRoot = path.join(tempRoot, 'harmony-missing');
      await fs.mkdir(harmonyRoot, { recursive: true });

      const config = withStatusBar(
        { name: 'test-app', slug: 'test-app' },
        { hidden: true, style: 'light' }
      );

      await expect(
        compileModsAsync(config, {
          projectRoot: tempRoot,
          harmonyProjectRoot: harmonyRoot,
          platforms: ['harmony'],
        })
      ).resolves.toBeDefined();
    });
  });
});
