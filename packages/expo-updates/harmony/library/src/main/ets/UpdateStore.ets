import { common } from '@kit.AbilityKit';
import { util, url } from '@kit.ArkTS';
import { preferences } from '@kit.ArkData';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { deviceInfo } from '@kit.BasicServicesKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';
import { ManifestAsset, UpdateManifest } from '@expo-rnoh/expo-manifests';
import { UpdateLog, UpdateOptionsOverride } from '@expo-rnoh/expo-updates-interface';
import { verifyAsset, verifyManifest } from './UpdateSignature';

interface SigningMetadata {
  keyid?: string;
  alg?: string;
}

interface UpdatesConfig {
  enabled?: boolean;
  url?: string;
  requestHeaders?: Record<string, string>;
  checkAutomatically?: string;
  codeSigningCertificate?: string;
  codeSigningMetadata?: SigningMetadata;
  disableAntiBrickingMeasures?: boolean;
}

interface EasConfig {
  projectId?: string;
}

interface Extra {
  eas?: EasConfig;
}

interface AppConfig {
  runtimeVersion?: string;
  version?: string;
  updates?: UpdatesConfig;
  extra?: Extra;
}

export interface SignedUpdate {
  body: string;
  signature: string;
}

export class UpdatePolicy {
  public runtime: string = '';
  public project: string = '';
  public enabled: boolean = false;
  public certificate: Uint8Array = new Uint8Array(0);
  public key: string = 'root';
  public options: UpdatesConfig = {};
  public automatic: string = 'NEVER';
  public build: string = '';

  constructor(ctx: common.UIAbilityContext) {
    const resource = ctx.resourceManager;
    let config: AppConfig;
    try {
      config = JSON.parse(decode(resource.getRawFileContentSync('app.config'))) as AppConfig;
    } catch (error) {
      return;
    }
    this.runtime = typeof config.runtimeVersion === 'string' ? config.runtimeVersion : '';
    this.options = config.updates ?? {};
    this.project = config.extra?.eas?.projectId ?? '';
    this.key = this.options.codeSigningMetadata?.keyid ?? 'root';
    if (!this.runtime || this.options.enabled === false || !this.options.url || deviceInfo.sdkApiVersion < 23) {
      return;
    }
    if (this.options.codeSigningMetadata?.alg && this.options.codeSigningMetadata.alg !== 'rsa-v1_5-sha256') {
      return;
    }
    if (!this.options.codeSigningCertificate || !this.options.url.startsWith('https://')) {
      return;
    }
    try {
      ensureEndpoint(this.options.url);
      this.certificate = resource.getRawFileContentSync('expo-updates.pem');
    } catch (error) {
      console.warn('Incomplete update configuration. Using embedded bundle.');
      return;
    }
    this.build = [this.runtime, this.project, this.options.url].join('|');
    this.enabled = this.certificate.length > 0;
    const policy = this.options.checkAutomatically ?? 'ON_LOAD';
    if (policy === 'ON_LOAD' || policy === 'ALWAYS') {
      this.automatic = 'ALWAYS';
    } else if (policy === 'ON_ERROR_RECOVERY' || policy === 'ERROR_RECOVERY_ONLY') {
      this.automatic = 'ERROR_RECOVERY_ONLY';
    } else if (policy === 'WIFI_ONLY') {
      this.automatic = 'WIFI_ONLY';
    }
  }
}

export function decode(bytes: Uint8Array): string {
  return util.TextDecoder.create('utf-8').decodeToString(bytes);
}

export function ensureEndpoint(value: string): void {
  const parsed = url.URL.parseURL(value);
  if (!value.startsWith('https://') || parsed.protocol !== 'https:' || !parsed.hostname ||
      parsed.username || parsed.password || parsed.hash) {
    throw new ExpoError('ERR_UPDATES_URL', 'Expected an HTTPS URL without credentials or fragments');
  }
}

class Cursor {
  public build: string = '';
  public current: string = '';
  public pending: string = '';
  public trial: string = '';
  public failed: string = '';
  public rollbackTime: number = 0;
  public restartCount: number = 0;
}

interface CachedManifest {
  directory: string;
  signed: SignedUpdate;
}

export class UpdateStore {
  public policy: UpdatePolicy;
  public current?: UpdateManifest;
  public localAssets: Record<string, string> = {};
  public duration: number = 0;
  public recovery: string = '';
  public override?: UpdateOptionsOverride;
  public headerOverride?: Record<string, string>;
  public cursor: Cursor = new Cursor();
  private readonly base: string;
  private readonly settings: preferences.Preferences;

  constructor(ctx: common.UIAbilityContext) {
    this.base = ctx.filesDir + '/expo-updates';
    this.policy = new UpdatePolicy(ctx);
    this.settings = preferences.getPreferencesSync(ctx, {name: 'expo-update-control'});
    const record = this.settings.getSync('log', '[]') as string;
    if (record) {
      try {
        this.entries = JSON.parse(record) as UpdateLog[];
      } catch (error) {
        this.entries = [];
      }
    }
    if (!this.policy.enabled) {
      return;
    }
    if (!fs.accessSync(this.base)) {
      fs.mkdirSync(this.base, true);
    }
    if (fs.accessSync(this.base + '/state.json')) {
      try {
        const cursor = JSON.parse(fs.readTextSync(this.base + '/state.json')) as Cursor;
        if (cursor.build === this.policy.build) {
          this.cursor = cursor;
        }
      } catch (error) {
        this.recovery = 'Update state unreadable';
      }
    }
    this.cursor.build = this.policy.build;
  }

  public entries: UpdateLog[] = [];

  public log(message: string, code: string = 'None', level: string = 'info'): void {
    const entry: UpdateLog = { timestamp: Date.now(), message: message, code: code, level: level };
    this.entries.push(entry);
    if (this.entries.length > 256) {
      this.entries.shift();
    }
    try {
      this.settings.putSync('log', JSON.stringify(this.entries));
      this.settings.flush().catch(() => console.warn('Unable to persist update log'));
    } catch (error) {
      console.warn('Unable to record update log');
    }
  }

  public async clearLog(): Promise<null> {
    this.entries = [];
    this.settings.deleteSync('log');
    await this.settings.flush();
    return null;
  }

  public ensureEnabled(): void {
    if (!this.policy.enabled) {
      throw new ExpoError('ERR_UPDATES_DISABLED', 'Updates require HTTPS, runtimeVersion and an embedded certificate');
    }
  }

  public save(): void {
    this.write(this.base + '/state.json', new util.TextEncoder().encodeInto(JSON.stringify(this.cursor)));
  }

  private write(path: string, bytes: Uint8Array): void {
    const temp = path + '.tmp';
    const file = fs.openSync(temp, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC);
    try {
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      if (fs.writeSync(file.fd, buffer) !== bytes.byteLength) {
        throw new ExpoError('ERR_UPDATES_IO', 'Incomplete update write');
      }
      fs.fsyncSync(file.fd);
    } finally {
      fs.closeSync(file);
    }
    fs.renameSync(temp, path);
  }

  public stageDirectory(): string {
    const dir = this.base + '/' + util.generateRandomUUID(true);
    fs.mkdirSync(dir);
    return dir;
  }

  public storeAsset(dir: string, asset: ManifestAsset, bytes: Uint8Array): void {
    this.write(dir + '/' + asset.filename(), bytes);
  }

  // Only reuse bytes from the last confirmed installation. Validate against
  // the new signed hash, including when the cache was altered after startup.
  public async reusableAsset(asset: ManifestAsset, limit: number): Promise<Uint8Array | undefined> {
    if (!this.cursor.current) return undefined;
    const path = this.path(this.cursor.current) + '/' + asset.filename();
    try {
      if (!fs.accessSync(path)) return undefined;
      const file = await fs.open(path, fs.OpenMode.READ_ONLY);
      try {
        const size = (await fs.stat(file.fd)).size;
        if (size < 1 || size > limit) return undefined;
        const bytes = new Uint8Array(size);
        if (await fs.read(file.fd, bytes.buffer) !== size) return undefined;
        await verifyAsset(bytes, asset.hash);
        return bytes;
      } finally { await fs.close(file); }
    } catch {
      return undefined;
    }
  }

  public commitDownload(dir: string, signed: SignedUpdate): void {
    const meta: CachedManifest = { directory: dir, signed: signed };
    this.write(dir + '/manifest.json', new util.TextEncoder().encodeInto(JSON.stringify(meta)));
    const previous = this.cursor.pending;
    this.cursor.pending = dir.substring(this.base.length + 1);
    try {
      this.save();
    } catch (error) {
      this.cursor.pending = previous;
      throw error as Error;
    }
    this.prune();
  }

  private prune(): void {
    const live = [this.cursor.current, this.cursor.pending, this.cursor.trial, this.cursor.failed];
    try {
      for (const id of fs.listFileSync(this.base)) {
        if (!live.includes(id) && new RegExp('^[0-9a-f-]{36}$', 'i').test(id)) {
          fs.rmdirSync(this.path(id));
        }
      }
    } catch (error) {
      console.warn('Unable to prune unused updates');
    }
  }

  public rejectTrial(): void {
    if (this.cursor.trial) {
      this.cursor.failed = this.cursor.trial;
      this.recovery = 'Last update exited before the first React commit';
      this.cursor.trial = '';
      this.save();
      this.log(this.recovery, 'UpdateFailedToLoad', 'error');
    }
  }

  public confirm(): void {
    if (this.cursor.trial && this.current) {
      this.cursor.current = this.cursor.trial;
      this.cursor.trial = '';
      this.save();
      this.log('New update reached first React commit');
    }
  }

  private path(directory: string): string {
    if (!new RegExp('^[0-9a-f-]{36}$', 'i').test(directory)) {
      throw new Error('Invalid update path');
    }
    return this.base + '/' + directory;
  }

  public manifest(directory: string): UpdateManifest {
    const cached = JSON.parse(fs.readTextSync(this.path(directory) + '/manifest.json')) as CachedManifest;
    return new UpdateManifest(cached.signed.body, this.policy.runtime, this.policy.project);
  }

  public async load(directory: string): Promise<ArrayBuffer> {
    const dir = this.path(directory);
    const cached = JSON.parse(fs.readTextSync(dir + '/manifest.json')) as CachedManifest;
    const signed = cached.signed;
    const bytes = new util.TextEncoder().encodeInto(signed.body);
    await verifyManifest(this.policy.certificate, this.policy.key, bytes, signed.signature);
    const manifest = new UpdateManifest(signed.body, this.policy.runtime, this.policy.project);
    const map: Record<string, string> = {};
    const assets = manifest.assets.concat([manifest.launchAsset]);
    let bundle = new ArrayBuffer(0);
    for (const asset of assets) {
      const path = dir + '/' + asset.filename();
      const file = await fs.open(path, fs.OpenMode.READ_ONLY);
      try {
        const size = (await fs.stat(file.fd)).size;
        if (size < 1 || size > 50 * 1024 * 1024) {
          throw new Error('Invalid update file size');
        }
        const buffer = new ArrayBuffer(size);
        if (await fs.read(file.fd, buffer) !== size) {
          throw new Error('Incomplete update data');
        }
        await verifyAsset(new Uint8Array(buffer), asset.hash);
        if (asset === manifest.launchAsset) {
          bundle = buffer;
        } else {
          map[asset.key] = fileUri.getUriFromPath(path);
        }
      } finally {
        await fs.close(file);
      }
    }
    this.localAssets = map;
    this.current = manifest;
    return bundle;
  }
}
