import { preferences } from '@kit.ArkData';
import { common, Want } from '@kit.AbilityKit';
import { connection } from '@kit.NetworkKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { UpdateOptionsOverride, UpdateState } from '@expo-rnoh/expo-updates-interface';
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
import { getUpdateStore } from './UpdateLaunch';
import { normalizeHeaders, UpdateRequests } from './UpdateRequests';
import { ensureEndpoint, UpdateStore } from './UpdateStore';

interface StateEvent {
  context: UpdateState;
}

export class UpdatesModule extends ExpoModule {
  public name: string = 'ExpoUpdates';
  private state: UpdateState = new UpdateState();
  private disposed: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    const store = getUpdateStore(context.ability);
    const policy = store.policy;
    const launched = store.current;
    this.constants['isEnabled'] = policy.enabled;
    this.constants['isEmbeddedLaunch'] = !launched;
    this.constants['isUsingEmbeddedAssets'] = !launched;
    this.constants['isEmergencyLaunch'] = Boolean(store.recovery);
    this.constants['runtimeVersion'] = policy.runtime;
    this.constants['launchDuration'] = store.duration;
    this.constants['checkAutomatically'] = policy.automatic;
    const headers = policy.options.requestHeaders;
    if (headers && headers['expo-channel-name']) {
      this.constants['channel'] = headers['expo-channel-name'];
    }
    if (store.recovery) {
      this.constants['emergencyLaunchReason'] = store.recovery;
    }
    if (launched) {
      this.constants['manifestString'] = launched.raw;
      this.constants['localAssets'] = store.localAssets;
      this.constants['updateId'] = launched.id;
      this.constants['commitTime'] = launched.createdAt;
    }
    this.state.restartCount = store.cursor.restartCount;
    this.constants['initialContext'] = this.state;
    const extra = preferences.getPreferencesSync(context.ability, { name: 'expo-updates' });
    const client = new UpdateRequests(store, extra, this.state, () => this.changed());
    this.methods.set('checkForUpdateAsync', () => client.perform(false));
    this.methods.set('fetchUpdateAsync', () => client.perform(true));
    this.methods.set('getExtraParamsAsync', async () => extra.getAllSync());
    this.methods.set('setExtraParamAsync', async (args: Object[]): Promise<null> => {
      const key = args[0] as string;
      const value = args[1] as string | null;
      if (typeof key !== 'string' || !key || key.length > 128 || (value !== null && typeof value !== 'string')) {
        throw new ExpoError('ERR_UPDATES_PARAMS', 'Invalid update parameter');
      }
      if (value === null) {
        extra.deleteSync(key);
      } else {
        const params: Record<string, string> = {};
        params[key.toLowerCase()] = value;
        ExpoHeaders.serialize(params);
        extra.putSync(key, value);
      }
      await extra.flush();
      return null;
    });
    this.methods.set('readLogEntriesAsync', async (args: Object[]) => {
      const age = args[0] as number;
      if (!Number.isFinite(age) || age < 0) {
        throw new ExpoError('ERR_UPDATES_READ_LOGS', 'Invalid maxAge');
      }
      const cutoff = Date.now() - age;
      return store.entries.filter(entry => entry.timestamp >= cutoff);
    });
    this.methods.set('clearLogEntriesAsync', () => store.clearLog());
    this.syncMethods.set('setUpdateURLAndRequestHeadersOverride', (args: Object[]) => {
      const value = args[0] as UpdateOptionsOverride | null;
      if (value) {
        if (!policy.options.disableAntiBrickingMeasures) {
          throw new ExpoError('ERR_UPDATES_OVERRIDE', 'URL override requires an explicit host opt-in');
        }
        ensureEndpoint(value.updateUrl);
        normalizeHeaders(value.requestHeaders ?? {});
      }
      store.override = value ?? undefined;
      return null;
    });
    this.syncMethods.set('setUpdateRequestHeadersOverride', (args: Object[]) => {
      const replacement = args[0] as Record<string, string> | null;
      if (replacement) {
        const allowed = normalizeHeaders(policy.options.requestHeaders ?? {});
        const changed = normalizeHeaders(replacement);
        for (const key of Object.keys(changed)) {
          if (!Object.keys(allowed).includes(key)) {
            throw new ExpoError('ERR_UPDATES_OVERRIDE', 'Only configured headers may be changed');
          }
          allowed[key] = changed[key];
        }
        store.headerOverride = allowed;
      } else {
        store.headerOverride = undefined;
      }
      return null;
    });
    this.syncMethods.set('markLaunchSuccessful', () => {
      try {
        store.confirm();
      } catch (error) {
        store.log('Unable to confirm update', 'UpdateFailedToLoad', 'warn');
      }
      return null;
    });
    this.methods.set('showReloadScreen', async (): Promise<null> => {
      context.splash(true, 0);
      return null;
    });
    this.methods.set('hideReloadScreen', async (): Promise<null> => {
      context.splash(false, 0);
      return null;
    });
    this.methods.set('reload', async (): Promise<null> => {
      store.ensureEnabled();
      this.restart(store, context.ability);
      return null;
    });
    if (policy.enabled && this.shouldCheck(store)) {
      this.state.isStartupProcedureRunning = true;
      setTimeout(() => {
        if (this.disposed) {
          return;
        }
        client.perform(true).catch(() => {
          store.log('Startup check failed', 'UpdateServerUnreachable', 'warn');
        }).finally(() => {
          this.state.isStartupProcedureRunning = false;
          this.changed();
        });
      }, 0);
    }
  }

  private shouldCheck(store: UpdateStore): boolean {
    const mode = store.policy.automatic;
    if (mode === 'WIFI_ONLY') {
      try {
        const current = connection.getNetCapabilitiesSync(connection.getDefaultNetSync());
        return current.bearerTypes.includes(connection.NetBearType.BEARER_WIFI);
      } catch (error) {
        return false;
      }
    }
    return mode === 'ALWAYS' || (mode === 'ERROR_RECOVERY_ONLY' && Boolean(store.recovery));
  }

  private changed(): void {
    this.state.sequenceNumber++;
    const event: StateEvent = { context: this.state };
    if (!this.disposed) {
      this.sendEvent('Expo.nativeUpdatesStateChangeEvent', JSON.stringify(event));
    }
  }

  private restart(store: UpdateStore, context: common.UIAbilityContext): void {
    if (this.state.isRestarting || this.state.isDownloading || this.state.isChecking) {
      throw new ExpoError('ERR_UPDATES_BUSY', 'An update operation is in progress');
    }
    this.state.isRestarting = true;
    this.changed();
    this.context.splash(true, 0);
    try {
      store.cursor.restartCount++;
      store.save();
      const want: Want = { bundleName: context.abilityInfo.bundleName, abilityName: context.abilityInfo.name };
      context.getApplicationContext().restartApp(want);
    } catch (error) {
      this.context.splash(false, 0);
      this.state.isRestarting = false;
      this.changed();
      throw new ExpoError('ERR_UPDATES_RELOAD', 'Unable to restart the application');
    }
  }

  public override destroy(): void {
    this.disposed = true;
  }
}
