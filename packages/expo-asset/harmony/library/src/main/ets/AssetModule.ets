import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, hash } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  rawAssetPath,
} from '@expo-rnoh/expo-modules-core';

interface BundledAssetEntry {
  name?: string;
  basename?: string;
  file?: string;
}

const BUNDLED_DIR = 'expo-assets';
const BUNDLED_MANIFEST = BUNDLED_DIR + '/manifest.json';
const HTTP_URI_REGEX = new RegExp('^https?://', 'i');
const EXT_REGEX = new RegExp('^[a-zA-Z0-9_+-]*$');
const MD5_REGEX = new RegExp('^[0-9a-f]{32}$', 'i');
const WHITESPACE_REGEX = new RegExp('\\s+', 'g');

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

function isSafeRelativeFileName(fileName: string): boolean {
  return (
    fileName.length > 0 &&
    !fileName.includes('/') &&
    !fileName.includes('\\') &&
    !fileName.includes('..')
  );
}

export class AssetModule extends Module {
  private manifestLoaded: boolean = false;
  private manifestEntries: BundledAssetEntry[] = [];

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAsset');
      AsyncFunction('downloadAsync', (args: Object[]): Promise<string> => {
        return this.download(args);
      });
    });
  }

  private getBundledManifest(): BundledAssetEntry[] {
    if (this.manifestLoaded) {
      return this.manifestEntries;
    }
    this.manifestLoaded = true;
    try {
      const bytes = this.context.ability.resourceManager.getRawFileContentSync(BUNDLED_MANIFEST);
      const rawText = util.TextDecoder.create('utf-8').decodeToString(bytes);
      const parsed = JSON.parse(rawText) as Object;
      if (Array.isArray(parsed)) {
        this.manifestEntries = parsed as BundledAssetEntry[];
      }
    } catch (error) {
      console.warn('ExpoAsset bundled manifest unavailable: ' + (error as Error).message);
      this.manifestEntries = [];
    }
    return this.manifestEntries;
  }

  private resolveBundledAssetPath(name: string): string {
    if (!name || name.startsWith('/') || name.includes('..') || name.includes('\\')) {
      throw new ExpoError('ERR_ASSET_URI', 'Invalid bundled asset name');
    }
    const entries = this.getBundledManifest();
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry) {
        continue;
      }
      const matches = entry.name === name || entry.basename === name || entry.file === name;
      if (matches && typeof entry.file === 'string' && isSafeRelativeFileName(entry.file)) {
        return BUNDLED_DIR + '/' + entry.file;
      }
    }
    return name;
  }

  private async readRawFile(path: string): Promise<ArrayBuffer> {
    try {
      const data = await this.context.ability.resourceManager.getRawFileContent(path);
      return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    } catch (error) {
      throw new ExpoError(
        'ERR_ASSET_DOWNLOAD',
        'Failed to read bundled asset "' + path + '": ' + (error as Error).message
      );
    }
  }

  private decodeDataUri(uri: string): ArrayBuffer {
    const commaIndex = uri.indexOf(',');
    if (commaIndex < 0) {
      throw new ExpoError('ERR_ASSET_URI', 'Invalid data URI');
    }
    const header = uri.substring(5, commaIndex);
    const payload = uri.substring(commaIndex + 1);
    const parts = header.split(';');
    let isBase64 = false;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].trim().toLowerCase() === 'base64') {
        isBase64 = true;
        break;
      }
    }
    try {
      if (isBase64) {
        const helper = new util.Base64Helper();
        const normalized = payload.replace(WHITESPACE_REGEX, '');
        if (normalized.length === 0) {
          return new ArrayBuffer(0);
        }
        const bytes = helper.decodeSync(normalized);
        return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      }
      const decoded = decodeURIComponent(payload);
      if (decoded.length === 0) {
        return new ArrayBuffer(0);
      }
      const bytes = new util.TextEncoder().encodeInto(decoded);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    } catch (error) {
      throw new ExpoError('ERR_ASSET_DOWNLOAD', 'Failed to decode data URI: ' + (error as Error).message);
    }
  }

  private async read(uri: string): Promise<ArrayBuffer> {
    if (uri.startsWith('data:')) {
      return this.decodeDataUri(uri);
    }
    if (uri.startsWith('resource://RAWFILE/') || uri.startsWith('asset://') || uri.startsWith('rawfile://')) {
      const path = rawAssetPath(uri);
      return await this.readRawFile(path);
    }
    if (!uri.includes(':')) {
      const path = this.resolveBundledAssetPath(uri);
      return await this.readRawFile(path);
    }
    if (!HTTP_URI_REGEX.test(uri)) {
      throw new ExpoError('ERR_ASSET_URI', 'Unsupported asset URI');
    }
    const client = http.createHttp();
    try {
      const response = await client.request(uri, { expectDataType: http.HttpDataType.ARRAY_BUFFER });
      if (response.responseCode < 200 || response.responseCode >= 300) {
        throw new ExpoError('ERR_ASSET_DOWNLOAD', 'HTTP status ' + String(response.responseCode));
      }
      if (!(response.result instanceof ArrayBuffer)) {
        throw new ExpoError('ERR_ASSET_DOWNLOAD', 'Unexpected HTTP response body type');
      }
      return response.result as ArrayBuffer;
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      throw new ExpoError('ERR_ASSET_DOWNLOAD', 'Asset download failed: ' + (error as Error).message);
    } finally {
      client.destroy();
    }
  }

  private async download(args: Object[]): Promise<string> {
    const rawUri: Object | null | undefined = args.length > 0 ? args[0] : null;
    if (rawUri === null || rawUri === undefined || typeof rawUri !== 'string') {
      throw new ExpoError('ERR_ASSET_URI', 'Asset URI must be a non-empty string');
    }
    const uri = rawUri as string;
    if (uri.trim().length === 0) {
      throw new ExpoError('ERR_ASSET_URI', 'Asset URI must be a non-empty string');
    }
    if (uri.startsWith('file://')) {
      return uri;
    }

    const rawExpected: Object | null | undefined = args.length > 1 ? args[1] : null;
    let expected: string | null = null;
    if (rawExpected !== null && rawExpected !== undefined) {
      if (typeof rawExpected !== 'string') {
        throw new ExpoError('ERR_ASSET_METADATA', 'Invalid asset MD5 hash');
      }
      const md5Text = rawExpected as string;
      if (md5Text.length > 0) {
        if (!MD5_REGEX.test(md5Text)) {
          throw new ExpoError('ERR_ASSET_METADATA', 'Invalid asset MD5 hash');
        }
        expected = md5Text;
      }
    }

    const rawExt: Object | null | undefined = args.length > 2 ? args[2] : '';
    let ext: string = '';
    if (rawExt !== null && rawExt !== undefined) {
      if (typeof rawExt !== 'string') {
        throw new ExpoError('ERR_ASSET_METADATA', 'Invalid asset extension');
      }
      const extText = rawExt as string;
      if (!EXT_REGEX.test(extText)) {
        throw new ExpoError('ERR_ASSET_METADATA', 'Invalid asset extension');
      }
      ext = extText;
    }

    const id = expected ?? await urlDigest(uri);
    const suffix = ext.length > 0 ? '.' + ext : '';
    const path = this.context.ability.cacheDir + '/ExponentAsset-' + id + suffix;

    let cacheHit = false;
    try {
      if (await fs.access(path)) {
        if (!expected) {
          cacheHit = true;
        } else {
          const actualHash = await hash.hash(path, 'md5');
          if (actualHash.toLowerCase() === expected.toLowerCase()) {
            cacheHit = true;
          }
        }
      }
    } catch (error) {
      console.warn('ExpoAsset cache check failed: ' + (error as Error).message);
      cacheHit = false;
    }
    if (cacheHit) {
      return fileUri.getUriFromPath(path);
    }

    const data = await this.read(uri);
    const temp = path + '.' + util.generateRandomUUID(true);
    let file: fs.File;
    try {
      file = await fs.open(temp, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
    } catch (error) {
      throw new ExpoError('ERR_ASSET_WRITE', 'Failed to open temp cache file: ' + (error as Error).message);
    }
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
      try {
        await fs.unlink(temp);
      } catch (cleanupError) {
        // Ignore cleanup failures so the original error is preserved.
        console.warn('ExpoAsset temp cleanup failed: ' + (cleanupError as Error).message);
      }
      throw error as Error;
    }
    return fileUri.getUriFromPath(path);
  }
}
