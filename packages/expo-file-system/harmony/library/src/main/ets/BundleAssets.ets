import { BusinessError } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

// Metro puts public assets below rawfile/assets. Do not expose the host JS,
// app config, certificates or other files at the rawfile root.
export const BUNDLE_ROOT: string = 'asset:///';

export function isAsset(uri: Object): boolean {
  return typeof uri === 'string' && uri.startsWith('asset://');
}

export interface FileRecordLike {
  uri: string;
  exists: boolean;
  isDirectory: boolean | null;
  size: number | null;
  modificationTime: number | null;
  creationTime: number | null;
}

export class AssetInfo implements FileRecordLike {
  public uri: string;
  public exists: boolean = false;
  public isDirectory: boolean | null = null;
  public size: number | null = 0;
  public modificationTime: number | null = null;
  public creationTime: number | null = null;
  constructor(uri: string) {
    this.uri = uri;
  }
}

export class BundleAssets {
  private context: ExpoModuleContext;
  constructor(context: ExpoModuleContext) {
    this.context = context;
  }

  private path(uri: string): string {
    const tail = decodeURIComponent(uri.substring('asset://'.length)).replace(/^\/+|\/+$/g, '');
    if (!tail) return 'assets';
    for (const name of tail.split('/')) {
      if (!name || name === '..' || name === '.' || name.includes('\\') || name.includes('\u0000')) {
        throw new ExpoError('ERR_FILE_URI', 'Invalid bundled asset path');
      }
    }
    return 'assets/' + tail;
  }

  public info(uri: string): AssetInfo {
    const key = this.path(uri);
    const data = new AssetInfo(uri);
    const resources = this.context.ability.resourceManager;
    if (key === 'assets') {
      data.exists = true;
      data.isDirectory = true;
      return data;
    }
    const slash = key.lastIndexOf('/');
    const parent = key.substring(0, slash);
    // ResourceManager reports missing files differently for compressed and
    // uncompressed assets. Check membership before opening a descriptor.
    if (!this.children(parent).includes(key.substring(slash + 1))) return data;
    try {
      const directory = resources.isRawDir(key);
      if (!directory) {
        try {
          const descriptor = resources.getRawFdSync(key);
          try {
            data.size = descriptor.length;
          } finally {
            resources.closeRawFdSync(key);
          }
        } catch (error) {
          // Compressed resources cannot always be opened as file descriptors.
          data.size = resources.getRawFileContentSync(key).byteLength;
        }
      }
      data.exists = true;
      data.isDirectory = directory;
    } catch (error) {
      throw new ExpoError('ERR_ASSET_READ', 'Cannot inspect ' + key + ': ' + (error as Error).message);
    }
    return data;
  }

  private children(key: string): string[] {
    try {
      const names = this.context.ability.resourceManager.getRawFileListSync(key);
      return names.map((value: string) => {
        const name = value.replace(/\/+$/, '');
        return name.substring(name.lastIndexOf('/') + 1);
      });
    } catch (error) {
      if (Number((error as BusinessError).code) === 9001005) return [];
      throw new ExpoError('ERR_ASSET_LIST', 'Cannot list ' + key + ': ' + (error as Error).message);
    }
  }

  public list(uri: string): AssetInfo[] {
    const key = this.path(uri);
    if (!this.info(uri).isDirectory) throw new ExpoError('ERR_FILE_TYPE', 'Expected a bundled directory');
    const prefix = key === 'assets' ? BUNDLE_ROOT : uri.replace(/\/+$/, '') + '/';
    return this.children(key).map((name: string) => this.info(prefix + encodeURIComponent(name)));
  }

  public read(uri: string): Uint8Array {
    return this.context.ability.resourceManager.getRawFileContentSync(this.path(uri));
  }

  public async readAsync(uri: string): Promise<Uint8Array> {
    return this.context.ability.resourceManager.getRawFileContent(this.path(uri));
  }
}
