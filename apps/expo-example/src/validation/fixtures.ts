import { CaseConditionError } from '../registry';
import { loaders } from './apiCatalog';
import { feature, type LabContext, type PublicItem } from './publicTypes';

// Only package entry points in the generated catalog can be loaded. User input is JSON, never code.
export function moduleFor(name: string): Record<string, any> {
  const load = loaders[name];
  if (!load) throw new CaseConditionError('此入口未安装 ' + name);
  try {
    return load();
  } catch (cause) {
    throw new CaseConditionError(name + ' 加载失败 · ' + String(cause));
  }
}
export function display(value: unknown): string {
  const visited = new WeakSet<object>();
  try {
    return (
      JSON.stringify(
        value,
        (k, v) => {
          if (
            /password|authorization|secret|accessToken|refreshToken|privateKey|rawResponse|phoneNumber|sessionToken/i.test(
              k
            )
          )
            return '[已隐藏]';
          if (typeof v === 'function') return '[函数]';
          if (typeof v === 'bigint') return v.toString();
          if (typeof v === 'string' && v.length > 300) return v.slice(0, 300) + '…';
          if (v instanceof ArrayBuffer) return Array.from(new Uint8Array(v).slice(0, 64));
          if (ArrayBuffer.isView(v))
            return Array.from(new Uint8Array(v.buffer, v.byteOffset, Math.min(v.byteLength, 64)));
          if (v && typeof v === 'object') {
            if (visited.has(v)) return '[重复引用]';
            visited.add(v);
            if (Array.isArray(v) && v.length > 10)
              return [...v.slice(0, 10), '共 ' + v.length + ' 项'];
          }
          return v;
        },
        2
      ) ?? String(value)
    ).slice(0, 1600);
  } catch {
    return '返回了不可序列化的对象';
  }
}
export const imageAsset = () => require('../../assets/image/sample.png');
export const videoAsset = () => require('../../assets/live-photo/video.mp4');

export function makeLab(report: (message: string) => void) {
  let active = true;
  const disposals: (() => unknown)[] = [];
  const ctx: LabContext = {
    active: () => active,
    report(message) {
      if (active) report(message);
    },
    dispose(clean) {
      if (active) disposals.unshift(clean);
      else
        void Promise.resolve()
          .then(clean)
          .catch(() => {});
    },
  };
  async function close() {
    if (!active) return;
    active = false;
    const errors: string[] = [];
    for (const dispose of disposals.splice(0)) {
      try {
        await dispose();
      } catch (e) {
        errors.push(String(e));
      }
    }
    if (errors.length) throw new Error('清理失败 · ' + errors.join(' · '));
  }
  return { ctx, close };
}

export class Fixtures {
  readonly key = 'expo-api-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  private cached = new Map<string, Promise<any>>();
  readonly event = (...args: unknown[]) => this.ctx.report('回调 ' + display(args));
  readonly failure = (e: unknown) => this.ctx.report('回调错误 ' + display(e));
  constructor(
    readonly ctx: LabContext,
    readonly item: PublicItem
  ) {}
  once(name: string, make: () => any) {
    if (!this.cached.has(name)) this.cached.set(name, Promise.resolve().then(make));
    return this.cached.get(name)!;
  }
  retain(obj: any, method = 'release') {
    if (typeof obj?.[method] === 'function') this.ctx.dispose(() => obj[method]());
    return obj;
  }
  async fileLab() {
    return this.once('files', () => {
      const { Directory, File, Paths } = moduleFor('expo-file-system');
      const dir = new Directory(Paths.cache, this.key);
      dir.create();
      this.ctx.dispose(() => {
        if (dir.exists) dir.delete();
      });
      const inner = new Directory(dir, 'nested');
      inner.create();
      const file = new File(dir, 'sample.json');
      file.create();
      file.write('{"name":"Harmony","id":57}');
      const copy = new File(dir, 'copy.json');
      return { dir, file, copy, inner };
    });
  }
  async database(name = 'db') {
    return this.once(name, async () => {
      const sql = moduleFor('expo-sqlite');
      const db = sql.openDatabaseSync(':memory:', { enableChangeListener: true });
      if (!/^SQLiteDatabase#close(Async|Sync)$/.test(this.item.key)) this.retain(db, 'closeSync');
      db.execSync(
        "CREATE TABLE items(id INTEGER PRIMARY KEY,label TEXT);INSERT INTO items VALUES (1,'示例')"
      );
      return db;
    });
  }
  async session() {
    return this.once('session', async () => {
      const db = await this.database();
      const session = db.createSessionSync();
      if (!feature(this.item).startsWith('close')) this.retain(session, 'closeSync');
      if (!feature(this.item).startsWith('attach')) {
        session.attachSync('items');
        db.runSync('INSERT INTO items VALUES (?,?)', 2, '第二条');
      }
      return session;
    });
  }
  async crypto() {
    return this.once('crypto', async () => {
      const api = moduleFor('expo-crypto');
      const key = this.retain(await api.AESEncryptionKey.generate());
      const sealed = this.retain(await api.aesEncryptAsync(Uint8Array.of(1, 2, 3, 4), key));
      return { key, sealed };
    });
  }
  async media(kind: 'png' | 'video') {
    return this.once(kind, async () => {
      const asset = moduleFor('expo-asset').Asset.fromModule(
        kind === 'png' ? imageAsset() : videoAsset()
      );
      await asset.downloadAsync();
      if (!asset.localUri) throw new CaseConditionError('加载本地样本失败');
      return asset.localUri;
    });
  }
  async value(token: any): Promise<any> {
    if (!this.ctx.active()) throw new CaseConditionError('用例已停止');
    if (Array.isArray(token)) return Promise.all(token.map((x) => this.value(x)));
    if (token && typeof token === 'object') {
      const pairs = await Promise.all(
        Object.entries(token).map(async ([k, v]) => [k, await this.value(v)])
      );
      return Object.fromEntries(pairs);
    }
    if (typeof token !== 'string' || !token.startsWith('$')) return token;
    switch (token) {
      case '$key':
        return this.key;
      case '$task':
        return 'expo-example.api-test';
      case '$event':
        return this.event;
      case '$failure':
        return this.failure;
      case '$focus':
        return () => {
          this.ctx.report('进入焦点');
          return () => this.ctx.report('离开焦点');
        };
      case '$yesterday':
        return new Date(Date.now() - 86400000);
      case '$today':
        return new Date();
      case '$abc':
        return new Uint8Array([97, 98, 99]);
      case '$bytes':
        return new Uint8Array([1, 2, 3, 4]);
      case '$keyBytes':
        return new Uint8Array(32).fill(37);
      case '$aes':
        return (await this.crypto()).key;
      case '$sealed':
        return (await this.crypto()).sealed;
      case '$combined':
      case '$iv':
      case '$ciphertext':
      case '$tag':
        return (await this.crypto()).sealed[token.slice(1)]();
      case '$font':
        return require('@expo/vector-icons/AntDesign').default.font.anticon;
      case '$image':
        return imageAsset();
      case '$assetIcon':
        return require('../../assets/app-icon.png');
      case '$png':
        return this.media('png');
      case '$video':
        return this.media('video');
      case '$movie':
        return { uri: await this.media('video') };
      case '$base64':
        return new (moduleFor('expo-file-system').File)(await this.media('png')).base64Sync();
      case '$file':
        return (await this.fileLab()).file.uri;
      case '$dir':
        return (await this.fileLab()).dir.uri;
      case '$child':
        return (await this.fileLab()).dir.uri + '/child';
      case '$copy':
        return (await this.fileLab()).copy.uri;
      case '$outputFile':
        return (await this.fileLab()).copy;
      case '$emitter':
        return this.once('emitter', () => new (moduleFor('expo-modules-core').EventEmitter)());
      case '$db':
      case '$db2':
        return this.database(token.slice(1));
      case '$dbName':
        return this.key + '.db';
      case '$transaction':
        return async (db: any) =>
          (db ?? (await this.database())).runSync("INSERT INTO items(label) VALUES ('事务')");
      case '$databaseBytes':
        return (await this.database()).serializeSync();
      case '$changes':
        return (await this.session()).createChangesetSync();
      case '$inverse':
        return (await this.session()).createInvertedChangesetSync();
      case '$notificationHandler':
        return async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        });
      case '$gl':
        return this.once('gl', async () => {
          const GL = moduleFor('expo-gl').GLView;
          const gl = await GL.createContextAsync();
          if (this.item.key !== 'GLView.destroyContextAsync')
            this.ctx.dispose(() => GL.destroyContextAsync(gl));
          gl.viewport(0, 0, 1, 1);
          gl.clearColor(0, 0, 1, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          return gl;
        });
      default:
        throw new CaseConditionError('缺少参数样本 ' + token + '，请提供用例所需值。');
    }
  }
  async resource(type: string): Promise<any> {
    return this.once('object:' + type, async () => {
      const api = moduleFor(this.item.entry);
      const method = feature(this.item);
      const track = (v: any, fn = 'release') => (method === fn ? v : this.retain(v, fn));
      switch (type) {
        case 'File':
          return (await this.fileLab()).file;
        case 'Directory':
          return (await this.fileLab()).inner;
        case 'FileHandle':
          return track((await this.fileLab()).file.open(), 'close');
        case 'Blob':
          return new api.Blob(['Expo 中文', Uint8Array.of(57)], { type: 'text/plain' });
        case 'Asset': {
          if (this.item.entry !== 'expo-asset') break;
          const asset = api.Asset.fromModule(imageAsset());
          if (method === 'downloaded' || method === 'localUri') await asset.downloadAsync();
          return asset;
        }
        case 'ImageRef':
          if (this.item.entry === 'expo-image-manipulator') {
            const context = await this.resource('ImageManipulatorContext');
            return track(await context.renderAsync());
          }
          return track(await moduleFor('expo-image').Image.loadAsync(imageAsset()));
        case 'ImageManipulatorContext':
          return track(api.ImageManipulator.manipulate(await this.media('png')));
        case 'VideoPlayer':
          return track(api.createVideoPlayer(await this.value('$movie')));
        case 'VideoThumbnail': {
          const player = this.retain(api.createVideoPlayer(await this.value('$movie')));
          const [frame] = await player.generateThumbnailsAsync(0);
          return track(frame);
        }
        case 'AudioPlayer':
          return track(api.createAudioPlayer(await this.value('$movie')));
        case 'AudioPlaylist':
          return track(api.createAudioPlaylist({ sources: [await this.value('$movie')] }));
        case 'AudioRecorder':
          return track(new api.AudioModule.AudioRecorder(api.RecordingPresets.HIGH_QUALITY));
        case 'AudioStream':
          return track(
            new api.AudioModule.AudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32' })
          );
        case 'AESEncryptionKey':
          return (await this.crypto()).key;
        case 'AESSealedData':
          return (await this.crypto()).sealed;
        case 'SQLiteDatabase':
          return this.database();
        case 'SQLiteStatement': {
          const st = (await this.database()).prepareSync('SELECT * FROM items');
          return method.startsWith('finalize') ? st : this.retain(st, 'finalizeSync');
        }
        case 'SQLiteSession':
          return this.session();
        case 'SQLiteTaggedQuery':
          return (await this.database()).sql`SELECT * FROM items`;
        case 'SQLiteStorage':
          return this.store();
        case 'AuthRequest':
          return new api.AuthRequest({
            clientId: 'expo-example',
            redirectUri: 'expoexample://auth',
            scopes: ['profile'],
          });
        case 'AuthError':
        case 'TokenError':
        case 'ResponseError':
          return new api[type]({ error: 'access_denied', error_description: '本地测试错误' });
        case 'TokenResponse':
          return new api.TokenResponse({
            accessToken: 'example',
            expiresIn: 60,
            issuedAt: Date.now() / 1000,
          });
        case 'AccessTokenRequest':
        case 'RefreshTokenRequest':
        case 'RevokeTokenRequest':
        case 'TokenRequest':
          return new api[type](
            {
              clientId: 'expo-example',
              code: 'example',
              redirectUri: 'expoexample://auth',
              refreshToken: 'example',
              token: 'example',
            },
            'authorization_code'
          );
        case 'DevToolsPluginClient': {
          if (!__DEV__) throw new CaseConditionError('需在连接 Metro 的开发环境中运行');
          const client = await api.getDevToolsPluginClientAsync('expo-example');
          return track(client, 'closeAsync');
        }
        case 'NetworkRequestObserver':
          return track(new api.default.NetworkRequestObserver(null));
        case 'DeviceSensor':
          return api.Accelerometer;
        case 'CameraNativeModule':
          return moduleFor('expo-modules-core').requireNativeModule('ExpoCamera');
        case 'ObserveModule':
          return api.Observe;
        case 'PictureRef':
          throw new CaseConditionError('请进入相机拍照引用用例，预览就绪后拍摄。');
        case 'Query':
          return new api.Query().limit(1);
        case 'Widget':
          return api.createWidget(
            'expo-example-api',
            JSON.stringify({
              root: { type: 'column', children: [{ type: 'text', props: { text: '示例 {{n}}' } }] },
            })
          );
        case 'LiveActivityFactory':
          return api.createLiveActivity(
            'expo-example-live',
            JSON.stringify({ root: { type: 'column', children: [] } })
          );
        case 'CodedError':
          return new api.CodedError('ERR_EXAMPLE', '预期错误');
        case 'UnavailabilityError':
          return new api.UnavailabilityError('Example', 'demo');
        case 'LegacyEventEmitter':
          return new api.LegacyEventEmitter(
            moduleFor('expo-modules-core').requireNativeModule('ExpoBattery')
          );
        case 'ExpoGlobal.EventEmitter':
        case 'ExpoGlobal.NativeModule':
        case 'ExpoGlobal.SharedObject':
        case 'ExpoGlobal.SharedRef':
          return track(new api[type.split('.')[1]!]());
      }
      throw new CaseConditionError(
        type + ' 需要先创建或选择专用测试对象，当前不主动读取个人数据。'
      );
    });
  }
  async store() {
    return this.once('storage', async () => {
      const name = this.key + '.db';
      const storage = new (moduleFor('expo-sqlite/kv-store').SQLiteStorage)(name);
      this.ctx.dispose(async () => {
        if (!feature(this.item).startsWith('close')) await storage.closeAsync();
        await moduleFor('expo-sqlite').deleteDatabaseAsync(name);
      });
      storage.setItemSync(this.key, '{"value":57}');
      return storage;
    });
  }
}
