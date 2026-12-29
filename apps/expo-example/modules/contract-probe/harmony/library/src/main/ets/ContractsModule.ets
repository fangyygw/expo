import { fileIo as fs } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Class,
  Constructor,
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  SharedObject,
  SharedRef,
  StaticFunction,
} from '@expo-rnoh/expo-modules-core';
import { JsonDictionary } from '@expo-rnoh/expo-json-utils';
import { EmbeddedManifest, ExpoUpdatesManifest, ManifestFactory, UpdateManifest } from '@expo-rnoh/expo-manifests';
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
import { UpdateState } from '@expo-rnoh/expo-updates-interface';
import { AppLoader } from '@expo-rnoh/unimodules-app-loader';
import { checkedItems, MenuItem } from '@expo-rnoh/expo-dev-menu-interface';

function verify(condition: boolean, reason: string): void {
  if (!condition) throw new Error(reason);
}
function rejects(fn: () => void): void {
  let failed = false;
  try { fn(); } catch (err) { failed = true; }
  verify(failed, 'Expected invalid input to be rejected');
}

class ProbeStats {
  public started: number = 0;
  public stopped: number = 0;
  public released: number = 0;
}

const probeStats: ProbeStats = new ProbeStats();
let moduleDynamicPropValue: string = 'initial';

class ProbeCounter extends SharedObject {
  public count: number = 0;
  public readonly tag: string = 'probe-counter';

  constructor(initialCount: number = 0) {
    super();
    this.count = initialCount;
  }

  public override getSharedObjectModuleName(): string {
    return 'ExpoExampleContracts';
  }

  public override getSharedObjectClassName(): string {
    return 'ProbeCounter';
  }

  public override onStartListeningToEvent(eventName: string): void {
    if (eventName === 'ping') {
      probeStats.started += 1;
    }
  }

  public override onStopListeningToEvent(eventName: string): void {
    if (eventName === 'ping') {
      probeStats.stopped += 1;
    }
  }

  public override sharedObjectDidRelease(): void {
    probeStats.released += 1;
  }
}

class ProbeRef extends SharedRef<string> {
  public override nativeRefType: string = 'probe';

  constructor(value: string) {
    super(value);
  }

  public override getSharedObjectModuleName(): string {
    return 'ExpoExampleContracts';
  }

  public override getSharedObjectClassName(): string {
    return 'ProbeRef';
  }
}

export class ContractsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoExampleContracts');

      Property(
        'probeDynamicProp',
        (): string => moduleDynamicPropValue,
        (args: Object[]): void => {
          moduleDynamicPropValue = args[0] as string;
        }
      );

      Function('resetProbeStats', (): null => {
        probeStats.started = 0;
        probeStats.stopped = 0;
        probeStats.released = 0;
        moduleDynamicPropValue = 'initial';
        return null;
      });

      Function('getProbeStats', (): Record<string, Object> => {
        const result: Record<string, Object> = {
          'started': probeStats.started,
          'stopped': probeStats.stopped,
          'released': probeStats.released,
        };
        return result;
      });

      Function('createProbeRef', (args: Object[]): ProbeRef => {
        const value = args.length > 0 && typeof args[0] === 'string' ? args[0] as string : 'default';
        return new ProbeRef(value);
      });

      Class('ProbeCounter', () => {
        Events('ping');

        Constructor((args: Object[]): ProbeCounter => {
          const initial = args.length > 0 && typeof args[0] === 'number' ? args[0] as number : 0;
          return new ProbeCounter(initial);
        });

        Property(
          'count',
          (args: Object[]): number => {
            const self = args[0] as ProbeCounter;
            return self.count;
          },
          (args: Object[]): void => {
            const self = args[0] as ProbeCounter;
            self.count = args[1] as number;
          }
        );

        Property('tag', (args: Object[]): string => {
          const self = args[0] as ProbeCounter;
          return self.tag;
        });

        Function('increment', (args: Object[]): number => {
          const self = args[0] as ProbeCounter;
          const delta = args.length > 1 && typeof args[1] === 'number' ? args[1] as number : 1;
          self.count += delta;
          return self.count;
        });

        Function('clone', (args: Object[]): ProbeCounter => {
          const self = args[0] as ProbeCounter;
          return new ProbeCounter(self.count);
        });

        AsyncFunction('incrementAsync', async (args: Object[]): Promise<number> => {
          const self = args[0] as ProbeCounter;
          const delta = args.length > 1 && typeof args[1] === 'number' ? args[1] as number : 1;
          self.count += delta;
          return self.count;
        });

        StaticFunction('fromDouble', (args: Object[]): ProbeCounter => {
          const input = args.length > 0 && typeof args[0] === 'number' ? args[0] as number : 0;
          return new ProbeCounter(input * 2);
        });

        Function('emitPing', (args: Object[]): null => {
          const self = args[0] as ProbeCounter;
          const payload = args.length > 1 ? args[1] : null;
          self.emit('ping', payload);
          return null;
        });
      });

      Class('ProbeRef', true, () => {
        Property('value', (args: Object[]): string => {
          const self = args[0] as ProbeRef;
          return self.ref;
        });
      });

      AsyncFunction('deliverTestWork', async (args: Object[]): Promise<string> => {
        const id = args[0] as number;
        const name = args[1] as string;
        verify(Number.isSafeInteger(id) && id > 0 &&
          ['expo-example.probe.worker.v1', 'expo-example.probe.fetch.v1', 'expo-example.fetch.v1'].includes(name), 'Invalid probe task');
        const queue = new AppLoader(this.appContext.ability.filesDir);
        queue.enqueue(id, name);
        const item = queue.pending().find(entry => entry.workId === id && entry.name === name);
        if (!item) throw new Error('Missing queued work');
        return item.eventId;
      });
      Function('isWorkPending', (args: Object[]): boolean => {
        return new AppLoader(this.appContext.ability.filesDir).pending().some(entry => entry.eventId === args[0]);
      });
      Function('echoBinarySync', (args: Object[]): Uint8Array => {
        const input = args[0] as Uint8Array;
        if (!(input instanceof Uint8Array)) {
          throw new Error('Expected Uint8Array input');
        }
        const out = new Uint8Array(input.byteLength);
        for (let i = 0; i < input.byteLength; i++) {
          out[i] = input[i] ^ 0x5a;
        }
        return out;
      });
      AsyncFunction('echoBinaryAsync', async (args: Object[]): Promise<ArrayBuffer> => {
        const input = args[0] as ArrayBuffer;
        if (!(input instanceof ArrayBuffer)) {
          throw new Error('Expected ArrayBuffer input');
        }
        const src = new Uint8Array(input);
        const out = new Uint8Array(src.byteLength);
        for (let i = 0; i < src.byteLength; i++) {
          out[i] = src[src.byteLength - 1 - i];
        }
        return out.buffer as ArrayBuffer;
      });
      Function('dictionary', (): string => {
        const d = JsonDictionary.parse(
          '{"a":{"message":"鸿蒙"},"list":[1,2],"empty":null,"blank":"","count":42,"enabled":true}'
        );
        verify(d.keys().length === 6 && d.has('a') && !d.has('toString'), 'has or keys mismatch');
        verify(d.get('toString') === undefined, 'unexpected inherited field');
        verify(d.dictionary('a').string('message') === '鸿蒙', 'invalid nested value');
        verify(d.optionalDictionary('a')?.string('message') === '鸿蒙', 'invalid optional dictionary');
        verify(d.optionalDictionary('empty') === null, 'expected null optional dictionary');
        verify(d.array('list').length === 2, 'invalid array length');
        verify(d.optionalArray('list')?.length === 2 && d.optionalArray('empty') === null, 'invalid optional array');
        verify(
          d.optionalString('empty', 'ok') === 'ok' && d.optionalString('blank', 'ok') === 'ok',
          'optionalString fallback failed'
        );
        verify(
          d.number('count') === 42 && d.optionalNumber('empty', 7) === 7,
          'number getter failed'
        );
        verify(
          d.boolean('enabled') === true && d.optionalBoolean('empty', false) === false,
          'boolean getter failed'
        );
        rejects(() => { d.string('list'); });
        rejects(() => { d.optionalString('count', 'ok'); });
        rejects(() => { d.number('empty'); });
        rejects(() => { d.boolean('a'); });
        rejects(() => { d.optionalArray('blank'); });
        return 'has/string/number/boolean/dictionary/array 及 optional* 与类型拒绝均通过';
      });
      Function('headers', (): string => {
        const values: Record<string,string> = { 'a': 'a,b', 'note': 'x"y' };
        const decoded = ExpoHeaders.parse(ExpoHeaders.serialize(values));
        verify(decoded['a'] === values['a'] && decoded['note'] === values['note'], 'invalid escaping');
        rejects(() => { ExpoHeaders.parse('a="one", a="two"'); });
        return '保留逗号和引号，拒绝重复字段';
      });
      Function('manifest', (): string => {
        const text = '{"id":"ecd6111d-24b7-41a2-b503-9d96361af011","createdAt":"2026-01-01T00:00:00Z","runtimeVersion":"57","launchAsset":{"url":"https://example.org/index.js","key":"app","hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},"assets":[]}';
        const manifest = new UpdateManifest(text, '57');
        verify(manifest.launchAsset.filename().endsWith('.js') && manifest.assets.length === 0, 'invalid launch file');
        rejects(() => { new UpdateManifest(text, '58'); });

        const optionalAssetsText = '{"id":"ecd6111d-24b7-41a2-b503-9d96361af011","createdAt":"2026-01-01T00:00:00Z","runtimeVersion":"57","launchAsset":{"url":"https://example.org/index.js","key":"app","hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}';
        verify(new UpdateManifest(optionalAssetsText, '57').assets.length === 0, 'omitted assets failed');
        const emptyExtText = '{"id":"ecd6111d-24b7-41a2-b503-9d96361af011","createdAt":"2026-01-01T00:00:00Z","runtimeVersion":"57","launchAsset":{"url":"https://example.org/index.js","key":"app","hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},"assets":[{"url":"https://example.org/raw","key":"raw","hash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","fileExtension":""}]}';
        const parsedEmptyExt = new UpdateManifest(emptyExtText, '57');
        verify(parsedEmptyExt.assets.length === 1 && parsedEmptyExt.assets[0].extension === '', 'empty extension failed');

        const updatesRaw = '{"id":"ecd6111d-24b7-41a2-b503-9d96361af011","createdAt":"2026-01-01T00:00:00Z","runtimeVersion":"57","metadata":{},"launchAsset":{"url":"https://example.org/bundle.js"},"extra":{"scopeKey":"@expo/example","eas":{"projectId":"proj-57"},"expoClient":{"name":"Demo","version":"1.0.0","extra":{"supportsRTL":true,"forcesRTL":false},"plugins":["expo-router",["expo-localization",{"supportsRTL":true}]]},"expoGo":{"developer":{"tool":"expo-cli"},"packagerOpts":{"dev":true}}}}';
        const updatesParsed = ManifestFactory.parse(updatesRaw);
        verify(updatesParsed instanceof ExpoUpdatesManifest, 'expected ExpoUpdatesManifest');
        const updates = updatesParsed as ExpoUpdatesManifest;
        verify(
          updates.getID() === 'ecd6111d-24b7-41a2-b503-9d96361af011' &&
            updates.getRuntimeVersion() === '57' &&
            updates.getScopeKey() === '@expo/example' &&
            updates.getEASProjectID() === 'proj-57' &&
            updates.getBundleURL() === 'https://example.org/bundle.js' &&
            updates.getName() === 'Demo' &&
            updates.getPluginProperties('expo-localization')?.boolean('supportsRTL') === true &&
            updates.supportsRTL() === true &&
            updates.forcesRTL() === false &&
            updates.isDevelopmentMode() === true,
          'ExpoUpdatesManifest getters failed'
        );

        const embeddedRaw = '{"id":"embedded-57","commitTime":1700000000000,"bundleUrl":"https://example.org/embedded.js","slug":"expo-demo"}';
        const embeddedParsed = ManifestFactory.parse(embeddedRaw);
        verify(embeddedParsed instanceof EmbeddedManifest, 'expected EmbeddedManifest');
        const embedded = embeddedParsed as EmbeddedManifest;
        verify(
          embedded.getID() === 'embedded-57' &&
            embedded.getCommitTimeLong() === 1700000000000 &&
            embedded.getBundleURL() === 'https://example.org/embedded.js' &&
            embedded.getScopeKey() === 'embedded-57' &&
            embedded.getSlug() === 'expo-demo',
          'EmbeddedManifest getters failed'
        );

        rejects(() => { ManifestFactory.parse('{"releaseId":"legacy"}'); });
        return 'UpdateManifest（含可选 assets / 空扩展名）、ExpoUpdatesManifest、EmbeddedManifest 及旧清单拒绝均通过';
      });
      Function('state', (): string => {
        const first = new UpdateState();
        const next = new UpdateState();
        first.isChecking = true;
        first.sequenceNumber++;
        verify(!next.isChecking && next.sequenceNumber === 0 && !next.isUpdatePending, 'shared update state');
        return '状态独立，初始序列为 0';
      });
      Function('menu', (): string => {
        const entries: MenuItem[] = [{ name: 'Alpha' }, { name: 'Beta' }];
        verify(checkedItems(entries).length === 2, 'menu missing');
        entries.push({ name: 'Alpha' });
        rejects(() => { checkedItems(entries); });
        return '两个菜单项已保留，重复名称被拒绝';
      });
      Function('work', (): string => {
        const path = this.appContext.ability.cacheDir + '/work-' + util.generateRandomUUID(true);
        const source = new AppLoader(path);
        try {
          source.enqueue(57, 'test');
          source.enqueue(57, 'test');
          const other = new AppLoader(path);
          const queue = other.pending();
          verify(queue.length === 1 && queue[0].workId === 57, 'pending queue');
          other.acknowledge(queue[0].eventId);
          verify(source.pending().length === 0, 'acknowledge');
          return '跨实例读回、去重和确认完成';
        } finally {
          if (fs.accessSync(path)) fs.rmdirSync(path);
        }
      });
    });
  }
}
