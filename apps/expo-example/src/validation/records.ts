import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';
import { feature, type PublicItem, type RunResult, assertResult } from './publicTypes';
import { Fixtures, moduleFor } from './fixtures';

const contact = /^Contact(?:$|\.create$|#)/;
const calendar = /^(?:createCalendar|ExpoCalendar(?:Event)?(?:$|#|\.get$))/;
const media = /^Asset(?:$|\.create$|\.delete$|#)/;
export function recordCase(item: PublicItem) {
  if (item.entry.endsWith('/legacy')) return false;
  const pkg = item.entry.split('/')[0];
  return (
    (pkg === 'expo-contacts' && contact.test(item.key)) ||
    (pkg === 'expo-calendar' && calendar.test(item.key)) ||
    (pkg === 'expo-media-library' && media.test(item.key))
  );
}
export function recordExample(item: PublicItem): unknown[] {
  const method = feature(item);
  if (method === 'getDetails') return [['givenName', 'familyName']];
  if (method === 'setFamilyName' || method === 'setGivenName') return ['更新测试'];
  if (method === 'update' || method === 'patch')
    return [item.entry.includes('calendar') ? { title: '示例更新' } : { givenName: '更新测试' }];
  return [];
}
function checkPermission(info: any) {
  if (!info?.granted)
    throw new CaseConditionError('请先在权限用例中授予读写权限。不会在此页面自动申请。');
}
function canCall(target: any, key: string) {
  if (typeof target?.[key] !== 'function')
    throw new CaseConditionError('本平台未实现 ' + key + '，没有执行该操作。');
}
// No record identifier comes from user input. Only objects created in this invocation are removed.
export async function runRecord(item: PublicItem, fx: Fixtures, input: any[]): Promise<RunResult> {
  const api = moduleFor(item.entry);
  const name = 'ExpoLab ' + fx.key;
  const method = feature(item);
  const invoked = item.key.includes('#');
  let owner: any;
  let child: any;
  let subject: any;
  let removed = false;
  let value: any;
  let checked = false;
  try {
    if (item.entry.startsWith('expo-contacts')) {
      checkPermission(await api.getPermissionsAsync());
      canCall(api.Contact, 'create');
      subject = owner = await api.Contact.create({ givenName: name, familyName: '测试联系人' });
      if (!invoked) {
        canCall(subject, 'getGivenName');
        assertResult((await subject.getGivenName()) === name, '新联系人的名字不符');
        checked = true;
      } else if (method === 'setGivenName' || method === 'setFamilyName') {
        canCall(subject, method);
        const text = String(input[0] ?? '更新测试');
        await subject[method](text);
        const fresh = new api.Contact(subject.id);
        const actual = await fresh[method === 'setGivenName' ? 'getGivenName' : 'getFamilyName']();
        assertResult(actual === text, '修改后重新读取的字段不匹配');
        checked = true;
      } else if (method === 'update' || method === 'patch') {
        canCall(subject, method);
        const text = String(input[0]?.givenName ?? '更新测试');
        await subject[method]({ givenName: text, familyName: '测试联系人' });
        assertResult(
          (await new api.Contact(subject.id).getGivenName()) === text,
          '更新后读取不一致'
        );
        checked = true;
      }
    } else if (item.entry.startsWith('expo-calendar')) {
      checkPermission(await api.getCalendarPermissions());
      canCall(api, 'createCalendar');
      owner = await api.createCalendar({ title: name, name });
      subject = owner;
      const start = new Date(Date.now() + 3600000);
      const end = new Date(start.getTime() + 1800000);
      if (item.key.startsWith('ExpoCalendarEvent') || method === 'createEvent') {
        child = await owner.createEvent({ title: name, startDate: start, endDate: end });
        subject = child;
      }
      if (method === 'get') {
        const C = item.key.startsWith('ExpoCalendarEvent')
          ? api.ExpoCalendarEvent
          : api.ExpoCalendar;
        canCall(C, 'get');
        const result = await C.get(subject.id);
        assertResult(result?.id === subject.id, '按 ID 读取失败');
        checked = true;
      } else if (method === 'listEvents') {
        value = await owner.listEvents(start, end);
        assertResult(Array.isArray(value), '事件列表格式错误');
        checked = true;
      } else if (method === 'update') {
        const patch =
          item.entry.startsWith('expo-calendar') &&
          !item.key.startsWith('ExpoCalendarEvent') &&
          String(Platform.OS) === 'harmony'
            ? { color: '#1188ff' }
            : { title: String(input[0]?.title ?? '临时活动') };
        await subject.update(patch);
        value = 'color' in patch ? subject.color : subject.title;
      } else if (!invoked || method === 'createEvent') {
        assertResult(Boolean(subject?.id), '未返回测试记录 ID');
        checked = true;
      }
    } else {
      checkPermission(await api.getPermissionsAsync());
      canCall(api.Asset, 'create');
      subject = owner = await api.Asset.create(await fx.media('png'));
      if (item.key === 'Asset.delete') {
        await api.Asset.delete([subject]);
        removed = true;
        value = '已删除测试副本';
      } else if (!invoked) {
        assertResult(
          (await subject.getWidth()) === 160 && (await subject.getHeight()) === 96,
          '导入图片的尺寸错误'
        );
        checked = true;
      }
    }
    if (invoked && !checked && method !== 'update') {
      if (item.kind === 'property') value = subject[method];
      else {
        canCall(subject, method);
        if (method === 'delete') {
          await subject.delete();
          removed = true;
          value = '已删除测试记录';
        } else if (/^get/.test(method)) value = await subject[method](...input);
        else throw new CaseConditionError('该操作需要额外的关联测试记录或系统表单。');
      }
      if (method === 'getWidth' || method === 'getHeight') {
        assertResult(value === (method === 'getWidth' ? 160 : 96), '测试图片尺寸不符');
        checked = true;
      }
    }
    return {
      checked,
      message: checked
        ? '已完成写入及结果校验，测试记录已清理'
        : '已完成 ' + method + '，返回类型 ' + typeof value + '，测试记录已清理',
    };
  } finally {
    try {
      if (child && !removed) await child.delete();
    } finally {
      if (owner && (!removed || child)) await owner.delete();
    }
  }
}
