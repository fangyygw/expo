import { JsonDictionary } from '@expo-rnoh/expo-json-utils';

export class ManifestAsset {
  public url: string;
  public hash: string;
  public key: string;
  public extension: string;

  constructor(data: JsonDictionary, launch: boolean) {
    this.url = data.string('url');
    this.hash = data.string('hash');
    this.key = data.string('key');
    this.extension = launch ? '.js' : data.optionalString('fileExtension');
    if (!this.url.startsWith('https://') || this.url.length > 8192 ||
        !new RegExp('^[A-Za-z0-9_-]{43}=?$').test(this.hash) ||
        !new RegExp('^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,255}$').test(this.key) ||
        ['__proto__', 'constructor', 'prototype'].includes(this.key) ||
        (this.extension && !new RegExp('^\\.[A-Za-z0-9_-]{1,16}$').test(this.extension))) {
      throw new Error('Invalid Expo update asset');
    }
  }

  public filename(): string {
    return this.hash.substring(0, 43) + this.extension;
  }
}

/** Validate the signed wire representation without rebuilding the signed JSON. */
export class UpdateManifest {
  public id: string;
  public createdAt: string;
  public launchAsset: ManifestAsset;
  public assets: ManifestAsset[] = [];
  public raw: string;

  constructor(raw: string, runtime: string, projectId: string = '') {
    const data = JsonDictionary.parse(raw);
    this.raw = raw;
    this.id = data.string('id').toLowerCase();
    this.createdAt = data.string('createdAt');
    const uuid = new RegExp('^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
    if (!uuid.test(this.id) || !Number.isFinite(Date.parse(this.createdAt)) ||
        !runtime || data.string('runtimeVersion') !== runtime) {
      throw new Error('Invalid ID, date or incompatible update runtime');
    }
    if (projectId && data.dictionary('extra').dictionary('eas').string('projectId') !== projectId) {
      throw new Error('Update belongs to a different Expo project');
    }
    this.launchAsset = new ManifestAsset(data.dictionary('launchAsset'), true);
    const rawAssets = data.optionalArray('assets');
    const items: Object[] = rawAssets === null ? [] : rawAssets;
    if (items.length > 1024) {
      throw new Error('Too many assets');
    }
    const keys = new Set<string>();
    keys.add(this.launchAsset.key);
    for (const item of items) {
      const asset = new ManifestAsset(new JsonDictionary(item), false);
      if (keys.has(asset.key)) {
        throw new Error('Duplicate Expo asset key');
      }
      keys.add(asset.key);
      this.assets.push(asset);
    }
  }
}
