import { fileIo as fs } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { JsonDictionary } from '@expo-rnoh/expo-json-utils';
import { UpdateManifest } from '@expo-rnoh/expo-manifests';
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

export class ContractsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoExampleContracts');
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
      Function('dictionary', (): string => {
        const d = JsonDictionary.parse('{"a":{"message":"鸿蒙"},"list":[1,2],"empty":null}');
        verify(d.keys().length === 3 && d.dictionary('a').string('message') === '鸿蒙', 'invalid nested value');
        verify(d.array('list').length === 2 && d.optionalString('empty','ok') === 'ok', 'list or null');
        verify(d.get('toString') === undefined, 'unexpected inherited field');
        rejects(() => { d.string('list'); });
        return '嵌套字段、数组、空值和类型错误检查通过';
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
        return '接受匹配的运行时版本，拒绝不兼容版本';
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
