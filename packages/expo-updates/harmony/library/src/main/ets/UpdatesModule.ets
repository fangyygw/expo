import { preferences } from '@kit.ArkData';
import { common, Want } from '@kit.AbilityKit';
import { connection } from '@kit.NetworkKit';
import {
  AsyncFunction,
  Constant,
  Events,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
  OnDestroy
} from '@expo-rnoh/expo-modules-core';
import { UpdateOptionsOverride, UpdateState } from '@expo-rnoh/expo-updates-interface';
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
import { getUpdateStore } from './UpdateLaunch';
import { normalizeHeaders, UpdateRequests } from './UpdateRequests';
import { ensureEndpoint, UpdateStore } from './UpdateStore';

interface StateEvent {
  context: UpdateState;
}

export class UpdatesModule extends Module {
  private state: UpdateState = new UpdateState();
  private disposed: boolean = false;
  private store: UpdateStore;
  private extra: preferences.Preferences;
  private client: UpdateRequests;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.store = getUpdateStore(context.ability);
    this.state.restartCount = this.store.cursor.restartCount;
    this.extra = preferences.getPreferencesSync(context.ability, { name: 'expo-updates' });
    this.client = new UpdateRequests(this.store, this.extra, this.state, () => this.changed());
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      const store = this.store;
      const policy = store.policy;
      const launched = store.current;
      const extra = this.extra;
      const client = this.client;

      Name('ExpoUpdates');
      Constant('isEnabled', (): boolean => policy.enabled);
      Constant('isEmbeddedLaunch', (): boolean => !launched);
      Constant('isUsingEmbeddedAssets', (): boolean => !launched);
      Constant('isEmergencyLaunch', (): boolean => Boolean(store.recovery));
      Constant('runtimeVersion', (): string => policy.runtime);
      Constant('launchDuration', (): number => store.duration);
      Constant('checkAutomatically', (): string => policy.automatic);
      const headers = policy.options.requestHeaders;
      if (headers && headers['expo-channel-name']) {
        const channel: string = headers['expo-channel-name'];
        Constant('channel', (): string => channel);
      }
      if (store.recovery) {
        Constant('emergencyLaunchReason', (): string => store.recovery);
      }
      if (launched) {
        const currentLaunched = launched;
        Constant('manifestString', (): string => currentLaunched.raw);
        Constant('localAssets', (): Record<string, string> => store.localAssets);
        Constant('updateId', (): string => currentLaunched.id);
        Constant('commitTime', (): string => currentLaunched.createdAt);
      }
      Constant('initialContext', (): UpdateState => this.state);
      Events('Expo.nativeUpdatesStateChangeEvent');

      AsyncFunction('checkForUpdateAsync', () => client.perform(false));
      AsyncFunction('fetchUpdateAsync', () => client.perform(true));
      AsyncFunction('getExtraParamsAsync', async () => extra.getAllSync());
      AsyncFunction('setExtraParamAsync', async (args: Object[]): Promise<null> => {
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
      AsyncFunction('readLogEntriesAsync', async (args: Object[]) => {
        const age = args[0] as number;
        if (!Number.isFinite(age) || age < 0) {
          throw new ExpoError('ERR_UPDATES_READ_LOGS', 'Invalid maxAge');
        }
        const cutoff = Date.now() - age;
        return store.entries.filter(entry => entry.timestamp >= cutoff);
      });
      AsyncFunction('clearLogEntriesAsync', () => store.clearLog());
      Function('setUpdateURLAndRequestHeadersOverride', (args: Object[]): null => {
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
      Function('setUpdateRequestHeadersOverride', (args: Object[]): null => {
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
      Function('markLaunchSuccessful', (): null => {
        try {
          store.confirm();
        } catch (error) {
          store.log('Unable to confirm update', 'UpdateFailedToLoad', 'warn');
        }
        return null;
      });
      AsyncFunction('showReloadScreen', async (): Promise<null> => {
        context.splash(true, 0);
        return null;
      });
      AsyncFunction('hideReloadScreen', async (): Promise<null> => {
        context.splash(false, 0);
        return null;
      });
      AsyncFunction('reload', async (): Promise<null> => {
        store.ensureEnabled();
        this.restart(store, context.ability);
        return null;
      });

      OnCreate(() => {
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
      });

      OnDestroy(() => {
        this.disposed = true;
      });
    });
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
}
