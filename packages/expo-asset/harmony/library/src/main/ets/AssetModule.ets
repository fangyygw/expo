import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, hash } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { ExpoError, ExpoModule, ExpoModuleContext, rawAssetPath } from '@expo-rnoh/expo-modules-core';

async function urlDigest(uri: string): Promise<string> {
  const md = cryptoFramework.createMd('MD5');
  await md.update({ data: new util.TextEncoder().encodeInto(uri) });
  const bytes = (await md.digest()).data;
  let digest = '';
  bytes.forEach((byte: number) => {
    digest += byte.toString(16).padStart(2, '0');
  });
  return digest;
}

export class AssetModule extends ExpoModule {
  public name: string = 'ExpoAsset';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('downloadAsync', (args: Object[]) => this.download(args));
  }

  private async read(uri: string): Promise<ArrayBuffer> {
    if (uri.startsWith('resource://RAWFILE/') || uri.startsWith('asset://') || uri.startsWith('rawfile://')) {
      const path = rawAssetPath(uri);
      const data = await this.context.ability.resourceManager.getRawFileContent(path);
      return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    }
    if (!/^https?:\/\//i.test(uri)) {
      throw new ExpoError('ERR_ASSET_URI', 'Unsupported asset URI');
    }
    const client = http.createHttp();
    try {
      const response = await client.request(uri, { expectDataType: http.HttpDataType.ARRAY_BUFFER });
      if (response.responseCode < 200 || response.responseCode >= 300) {
        throw new ExpoError('ERR_ASSET_DOWNLOAD', 'HTTP status ' + String(response.responseCode));
      }
      return response.result as ArrayBuffer;
    } finally {
      client.destroy();
    }
  }

  private async download(args: Object[]): Promise<string> {
    const uri = args[0] as string;
    if (uri.startsWith('file://')) {
      return uri;
    }
    const expected = args[1] as string | null;
    const ext = args[2] as string;
    if (!/^[a-zA-Z0-9_-]*$/.test(ext) || (expected !== null && !/^[0-9a-f]{32}$/i.test(expected))) {
      throw new ExpoError('ERR_ASSET_METADATA', 'Invalid asset extension or MD5');
    }
    const id = expected ?? await urlDigest(uri);
    const path = this.context.ability.cacheDir + '/ExponentAsset-' + id + '.' + ext;
    if (await fs.access(path)) {
      if (!expected || (await hash.hash(path, 'md5')).toLowerCase() === expected.toLowerCase()) {
        return fileUri.getUriFromPath(path);
      }
    }
    const data = await this.read(uri);
    const temp = path + '.' + util.generateRandomUUID(true);
    const file = await fs.open(temp, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
    try {
      try {
        const written = await fs.write(file.fd, data);
        if (written !== data.byteLength) {
          throw new ExpoError('ERR_ASSET_WRITE', 'Incomplete cache write');
        }
      } finally {
        await fs.close(file);
      }
      await fs.rename(temp, path);
    } catch (error) {
      await fs.unlink(temp);
      throw error as Error;
    }
    return fileUri.getUriFromPath(path);
  }
}
