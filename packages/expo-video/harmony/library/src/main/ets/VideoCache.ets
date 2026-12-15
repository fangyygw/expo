import { util } from '@kit.ArkTS';
import { preferences } from '@kit.ArkData';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { fileIo as fs } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import { ExpoError, ExpoModuleContext, MediaCache, MediaSource } from '@expo-rnoh/expo-modules-core';

class Entry {
  public path: string;
  public size: number;
  public time: number;

  constructor(path: string) {
    this.path = path;
    const stat = fs.statSync(path);
    this.size = stat.size;
    this.time = stat.mtime;
  }
}

function keyFor(source: MediaSource): string {
  const md = cryptoFramework.createMd('SHA256');
  const headers: Record<string, string> = source.headers ?? {};
  const sorted = Object.keys(headers).sort().map((k: string) => [k, headers[k]]);
  md.updateSync({ data: new util.TextEncoder().encodeInto(JSON.stringify([source.uri, sorted])) });
  let key = '';
  md.digestSync().data.forEach((byte: number) => {
    key += byte.toString(16).padStart(2, '0');
  });
  return key;
}

// A miss never blocks initial playback. Only complete progressive files can become cache hits.
// Concurrent players for one source share one fill, and the last release cancels unfinished work.
export class VideoCache implements MediaCache {
  private directory: string;
  private preferences: preferences.Preferences;
  private limit: number;
  private players: Set<number> = new Set();
  private paths: Map<number, string> = new Map();
  private pending: Map<string, () => void> = new Map();

  constructor(context: ExpoModuleContext) {
    this.directory = context.ability.cacheDir + '/expo-video/';
    this.preferences = preferences.getPreferencesSync(context.ability, { name: 'expo-video-cache' });
    this.limit = this.preferences.getSync('maxBytes', 1024 * 1024 * 1024) as number;
  }

  public register(id: number): void {
    this.players.add(id);
  }

  public unregister(id: number): void {
    this.detach(id);
    this.players.delete(id);
  }

  private assertIdle(): void {
    if (this.players.size !== 0) {
      throw new ExpoError('ERR_VIDEO_CACHE_IN_USE', 'Release all VideoPlayer instances before changing the cache.');
    }
  }

  private files(): Entry[] {
    if (!fs.accessSync(this.directory)) return [];
    const files: Entry[] = [];
    for (const name of fs.listFileSync(this.directory)) {
      if (/^[0-9a-f]{64}\.media$/.test(name)) files.push(new Entry(this.directory + name));
    }
    return files;
  }

  public size(): number {
    return this.files().reduce((n: number, item: Entry) => n + item.size, 0);
  }

  private trim(limit: number): boolean {
    const files = this.files().sort((a: Entry, b: Entry) => a.time - b.time);
    let size = files.reduce((n: number, item: Entry) => n + item.size, 0);
    const protectedFiles = new Set<string>(Array.from(this.paths.values()));
    for (const file of files) {
      if (size <= limit) break;
      if (protectedFiles.has(file.path)) continue;
      fs.unlinkSync(file.path);
      size -= file.size;
    }
    return size <= limit;
  }

  public async resize(bytes: number): Promise<undefined> {
    this.assertIdle();
    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      throw new ExpoError('ERR_VIDEO_CACHE_SIZE', 'Cache size must be a non-negative integer in bytes.');
    }
    this.trim(bytes);
    this.preferences.putSync('maxBytes', bytes);
    this.limit = bytes;
    await this.preferences.flush();
    return undefined;
  }

  public async clear(): Promise<undefined> {
    this.assertIdle();
    if (fs.accessSync(this.directory)) {
      for (const name of fs.listFileSync(this.directory)) {
        if (/^[0-9a-f]{64}\.(media|part)$/.test(name)) fs.unlinkSync(this.directory + name);
      }
    }
    return undefined;
  }

  public detach(id: number): void {
    const path = this.paths.get(id);
    this.paths.delete(id);
    if (path && !Array.from(this.paths.values()).includes(path)) this.pending.get(path)?.();
  }

  public resolve(id: number, source: MediaSource): string | undefined {
    const uri = source.uri ?? '';
    if (!source.useCaching || !this.limit || !/^https?:\/\//i.test(uri) || source.drm ||
      /\.(m3u8|mpd|ism)(?:[?#]|$)/i.test(uri) ||
      (source.contentType && !['auto', 'progressive'].includes(source.contentType))) return undefined;
    if (source.headers && Object.keys(source.headers).some((k: string) => /^(authorization|cookie|range)$/i.test(k))) {
      return undefined;
    }
    try {
      if (!fs.accessSync(this.directory)) fs.mkdirSync(this.directory, true);
      const path = this.directory + keyFor(source) + '.media';
      this.paths.set(id, path);
      if (fs.accessSync(path)) {
        fs.utimes(path, Date.now());
        return path;
      }
      if (!this.pending.has(path) && this.pending.size < 2) this.fill(path, source);
    } catch (error) {
      this.detach(id);
    }
    return undefined;
  }

  private fill(path: string, source: MediaSource): void {
    const temp = path.slice(0, -6) + '.part';
    const file = fs.openSync(temp, fs.OpenMode.WRITE_ONLY | fs.OpenMode.CREATE | fs.OpenMode.TRUNC);
    const client = http.createHttp();
    let bytes = 0;
    let done = false;
    let ended = false;
    let status = 0;
    let length = -1;
    const finish = (success: boolean): void => {
      if (done) return;
      done = true;
      this.pending.delete(path);
      client.destroy();
      fs.closeSync(file);
      try {
        if (success && bytes > 0 && (length < 0 || length === bytes) && this.trim(this.limit - bytes)) {
          fs.renameSync(temp, path);
          return;
        }
      } catch (error) {
        // Cache failure does not invalidate the AVPlayer's independent network request.
      }
      try { fs.unlinkSync(temp); } catch (error) {}
    };
    this.pending.set(path, () => finish(false));
    try {
      client.on('headersReceive', (value: Object) => {
        if (done) return;
        const headers = value as Record<string, string>;
        for (const name of Object.keys(headers)) {
          const header = String(headers[name]);
          if (name.toLowerCase() === 'content-length') length = Number(header);
          if ((name.toLowerCase() === 'cache-control' && /no-store|no-cache|private/i.test(header)) ||
            (name.toLowerCase() === 'content-type' && /mpegurl|dash\+xml|text\/|json/i.test(header)) ||
            length > this.limit) {
            finish(false);
            return;
          }
        }
      });
      client.on('dataReceive', (data: ArrayBuffer) => {
        if (done) return;
        bytes += data.byteLength;
        try {
          if (bytes > this.limit || fs.writeSync(file.fd, data) !== data.byteLength) finish(false);
        } catch (error) { finish(false); }
      });
      client.on('dataEnd', () => {
        ended = true;
        if (status) finish(status === 200);
      });
      client.requestInStream(source.uri as string, {
        method: http.RequestMethod.GET, header: source.headers, usingCache: false,
        connectTimeout: 10000, readTimeout: 30000
      }).then((code: number) => {
        status = code;
        if (ended || code !== 200) finish(code === 200);
      }).catch(() => finish(false));
    } catch (error) { finish(false); }
  }
}
