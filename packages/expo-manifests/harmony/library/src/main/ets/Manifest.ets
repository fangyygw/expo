import { JsonDictionary } from '@expo-rnoh/expo-json-utils';

function safeOptionalString(dict: JsonDictionary | null, key: string): string | null {
  if (dict === null || !dict.has(key)) {
    return null;
  }
  const value = dict.get(key);
  if (typeof value === 'string') {
    return value;
  }
  return null;
}

function safeOptionalBoolean(dict: JsonDictionary | null, key: string): boolean | null {
  if (dict === null || !dict.has(key)) {
    return null;
  }
  const value = dict.get(key);
  if (typeof value === 'boolean') {
    return value;
  }
  return null;
}

function safeOptionalDictionary(dict: JsonDictionary | null, key: string): JsonDictionary | null {
  if (dict === null || !dict.has(key)) {
    return null;
  }
  const value = dict.get(key);
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return new JsonDictionary(value as Object);
  }
  return null;
}

/**
 * Base manifest wrapper aligned with upstream Android `Manifest.kt` and iOS `Manifest.swift`.
 */
export abstract class Manifest {
  protected readonly json: JsonDictionary;

  constructor(json: JsonDictionary) {
    this.json = json;
  }

  public getRawJson(): JsonDictionary {
    return this.json;
  }

  public toString(): string {
    const keys = this.json.keys();
    const record: Record<string, Object> = {};
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = this.json.get(key);
      if (value !== undefined) {
        record[key] = value;
      }
    }
    return JSON.stringify(record);
  }

  public abstract getStableLegacyID(): string | null;

  public abstract getScopeKey(): string;

  public abstract getEASProjectID(): string | null;

  public abstract getBundleURL(): string;

  public abstract getExpoGoSDKVersion(): string | null;

  public abstract getAssets(): Object[] | null;

  public abstract getExpoGoConfigRootObject(): JsonDictionary | null;

  public abstract getExpoClientConfigRootObject(): JsonDictionary | null;

  public abstract getSlug(): string | null;

  public abstract getAppKey(): string | null;

  public getLegacyID(): string {
    return this.json.string('id');
  }

  public getRevisionId(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'revisionId');
  }

  public getMetadata(): JsonDictionary | null {
    return this.json.optionalDictionary('metadata');
  }

  public isDevelopmentMode(): boolean {
    const expoGo = this.getExpoGoConfigRootObject();
    if (expoGo === null || !expoGo.has('developer')) {
      return false;
    }
    const packagerOpts = safeOptionalDictionary(expoGo, 'packagerOpts');
    return safeOptionalBoolean(packagerOpts, 'dev') === true;
  }

  public isDevelopmentSilentLaunch(): boolean {
    const expoGo = this.getExpoGoConfigRootObject();
    const devClient = safeOptionalDictionary(expoGo, 'developmentClient');
    return safeOptionalBoolean(devClient, 'silentLaunch') === true;
  }

  public isUsingDeveloperTool(): boolean {
    const developer = this.getDeveloper();
    return developer !== null && developer.has('tool');
  }

  public getDebuggerHost(): string | null {
    return safeOptionalString(this.getExpoGoConfigRootObject(), 'debuggerHost');
  }

  public getMainModuleName(): string {
    return safeOptionalString(this.getExpoGoConfigRootObject(), 'mainModuleName') ?? 'main';
  }

  public getHostUri(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'hostUri');
  }

  public isVerified(): boolean {
    return safeOptionalBoolean(this.json, 'isVerified') === true;
  }

  public getName(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'name');
  }

  public getVersion(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'version');
  }

  public getUpdatesInfo(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'updates');
  }

  public getNotificationPreferences(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'notification');
  }

  public getExperiments(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'experiments');
  }

  public getPrimaryColor(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'primaryColor');
  }

  public getOrientation(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'orientation');
  }

  public getIconUrl(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'iconUrl');
  }

  public getExpoGoUsername(): string | null {
    return safeOptionalString(this.getExpoGoConfigRootObject(), 'username');
  }

  public getDeveloper(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoGoConfigRootObject(), 'developer');
  }

  public getHarmonyConfig(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'harmony');
  }

  public getAndroidConfig(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'android');
  }

  public getIOSConfig(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'ios');
  }

  public getUserInterfaceStyle(): string | null {
    const harmonyValue = safeOptionalString(this.getHarmonyConfig(), 'userInterfaceStyle');
    if (harmonyValue !== null) {
      return harmonyValue;
    }
    const androidValue = safeOptionalString(this.getAndroidConfig(), 'userInterfaceStyle');
    if (androidValue !== null) {
      return androidValue;
    }
    const iosValue = safeOptionalString(this.getIOSConfig(), 'userInterfaceStyle');
    if (iosValue !== null) {
      return iosValue;
    }
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'userInterfaceStyle');
  }

  public getBackgroundColor(): string | null {
    const harmonyValue = safeOptionalString(this.getHarmonyConfig(), 'backgroundColor');
    if (harmonyValue !== null) {
      return harmonyValue;
    }
    const androidValue = safeOptionalString(this.getAndroidConfig(), 'backgroundColor');
    if (androidValue !== null) {
      return androidValue;
    }
    const iosValue = safeOptionalString(this.getIOSConfig(), 'backgroundColor');
    if (iosValue !== null) {
      return iosValue;
    }
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'backgroundColor');
  }

  public supportsRTL(): boolean {
    const extra = safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'extra');
    return safeOptionalBoolean(extra, 'supportsRTL') === true;
  }

  public forcesRTL(): boolean {
    const extra = safeOptionalDictionary(this.getExpoClientConfigRootObject(), 'extra');
    return safeOptionalBoolean(extra, 'forcesRTL') === true;
  }

  public getFacebookAppId(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'facebookAppId');
  }

  public getFacebookApplicationName(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'facebookDisplayName');
  }

  public getFacebookAutoInitEnabled(): boolean {
    return safeOptionalBoolean(this.getExpoClientConfigRootObject(), 'facebookAutoInitEnabled') === true;
  }

  public getPluginProperties(packageName: string): JsonDictionary | null {
    const clientConfig = this.getExpoClientConfigRootObject();
    if (clientConfig === null) {
      return null;
    }
    const plugins = clientConfig.optionalArray('plugins');
    if (plugins === null) {
      return null;
    }
    for (let i = 0; i < plugins.length; i++) {
      const entry = plugins[i];
      if (typeof entry === 'string') {
        continue;
      }
      if (!Array.isArray(entry)) {
        throw new TypeError('Value for (key = plugins) has incorrect type');
      }
      const items = entry as Object[];
      if (items.length === 0) {
        throw new TypeError('Value for (key = plugins) has incorrect type');
      }
      const name = items[0];
      if (typeof name !== 'string') {
        continue;
      }
      if (items.length >= 2) {
        const props = items[1];
        if (props !== null && typeof props === 'object' && !Array.isArray(props)) {
          if (name === packageName) {
            return new JsonDictionary(props as Object);
          }
        }
      }
    }
    return null;
  }

  public static fromManifestJson(manifestJson: JsonDictionary): Manifest {
    if (manifestJson.has('releaseId')) {
      throw new Error('Legacy manifests are no longer supported');
    }
    if (manifestJson.has('metadata')) {
      return new ExpoUpdatesManifest(manifestJson);
    }
    return new EmbeddedManifest(manifestJson);
  }
}

export class ExpoUpdatesManifest extends Manifest {
  constructor(json: JsonDictionary) {
    super(json);
  }

  public getID(): string {
    return this.json.string('id');
  }

  public override getStableLegacyID(): string | null {
    return null;
  }

  public override getScopeKey(): string {
    return this.json.dictionary('extra').string('scopeKey');
  }

  public override getEASProjectID(): string | null {
    const easConfig = safeOptionalDictionary(this.getExtra(), 'eas');
    return safeOptionalString(easConfig, 'projectId');
  }

  public getRuntimeVersion(): string {
    return this.json.string('runtimeVersion');
  }

  public getLaunchAsset(): JsonDictionary {
    return this.json.dictionary('launchAsset');
  }

  public override getBundleURL(): string {
    return this.getLaunchAsset().string('url');
  }

  public override getAssets(): Object[] | null {
    return this.json.optionalArray('assets');
  }

  public getCreatedAt(): string {
    return this.json.string('createdAt');
  }

  public override getExpoGoSDKVersion(): string | null {
    return safeOptionalString(this.getExpoClientConfigRootObject(), 'sdkVersion');
  }

  public override getExpoGoConfigRootObject(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExtra(), 'expoGo');
  }

  public override getExpoClientConfigRootObject(): JsonDictionary | null {
    return safeOptionalDictionary(this.getExtra(), 'expoClient');
  }

  public override getSlug(): string | null {
    return null;
  }

  public override getAppKey(): string | null {
    return null;
  }

  private getExtra(): JsonDictionary | null {
    return this.json.optionalDictionary('extra');
  }
}

export class EmbeddedManifest extends Manifest {
  constructor(json: JsonDictionary) {
    super(json);
  }

  public getID(): string {
    return this.json.string('id');
  }

  public getCommitTimeLong(): number {
    return this.json.number('commitTime');
  }

  public override getStableLegacyID(): string {
    return safeOptionalString(this.json, 'originalFullName') ?? this.getLegacyID();
  }

  public override getScopeKey(): string {
    return safeOptionalString(this.json, 'scopeKey') ?? this.getStableLegacyID();
  }

  public override getEASProjectID(): string | null {
    return safeOptionalString(this.json, 'projectId');
  }

  public override getAssets(): Object[] | null {
    return this.json.optionalArray('assets');
  }

  public override getBundleURL(): string {
    return this.json.string('bundleUrl');
  }

  public override getExpoGoSDKVersion(): string | null {
    return safeOptionalString(this.json, 'sdkVersion');
  }

  public override getExpoGoConfigRootObject(): JsonDictionary {
    return this.json;
  }

  public override getExpoClientConfigRootObject(): JsonDictionary {
    return this.json;
  }

  public override getSlug(): string | null {
    return safeOptionalString(this.json, 'slug');
  }

  public override getAppKey(): string | null {
    return safeOptionalString(this.json, 'appKey');
  }
}

export class ManifestFactory {
  public static manifestForManifestJson(manifestJson: JsonDictionary): Manifest {
    return Manifest.fromManifestJson(manifestJson);
  }

  public static parse(raw: string): Manifest {
    return Manifest.fromManifestJson(JsonDictionary.parse(raw));
  }
}
