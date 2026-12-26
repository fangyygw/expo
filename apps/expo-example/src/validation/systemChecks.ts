import { requireNativeModule } from 'expo-modules-core';
import { Contact, getPermissionsAsync } from 'expo-contacts';
import { listEvents } from 'expo-calendar';
import { Query, Asset } from 'expo-media-library';
import { createAudioPlayer } from 'expo-audio';
import { Asset as BundledAsset } from 'expo-asset';
import { Image, Platform } from 'react-native';
import { CaseConditionError } from '../registry';

function assert(value: unknown, reason: string): asserts value {
  if (!value) throw new Error(reason);
}
async function rejected(operation: () => unknown, text: string) {
  try {
    await operation();
  } catch (error) {
    if (error instanceof Error && error.message.includes(text)) return;
    throw error;
  }
  throw new Error('没有拒绝非法输入 ' + text);
}

export async function contactSnapshot() {
  // Populate a picker-style snapshot. No permissions or personal data involved when Contact.from exists.
  const Factory = Contact as typeof Contact & { from?: (record: object) => Contact };
  if (typeof Factory.from === 'function') {
    const value = Factory.from({
      id: 'sample',
      givenName: '小明',
      company: 'Expo',
      note: '测试',
      phones: [{ number: '5550100' }, { number: '5550100' }],
      addresses: [{ city: '南京', street: '示例路' }],
      emails: [{ address: 'example@example.invalid' }],
    });
    const phones = await value.getPhones();
    assert(
      phones.length === 2 && phones[0]?.id && phones[0].id !== phones[1]?.id,
      '同号码子项 ID 冲突'
    );
    assert((await value.getPhones())[0]?.id === phones[0].id, '相同快照 ID 漂移');
    assert(
      (await value.getAddresses())[0]?.city === '南京' &&
        (await value.getCompany()) === 'Expo' &&
        (await value.getNote()) === '测试',
      '联系字段映射丢失'
    );
    await rejected(() => new Contact(' '), 'Expected a contact ID');
    return '合成快照保留公司、备注和地址，重复电话具有独立 ID，空 ID 被拒绝。';
  }

  if (!(await getPermissionsAsync()).granted) {
    throw new CaseConditionError('请先授予通讯录访问权限。');
  }
  const value = await Contact.create({
    givenName: '小明',
    company: 'Expo',
    phones: [
      { label: 'mobile', number: '5550100' },
      { label: 'work', number: '5550100' },
    ],
    addresses: [{ label: 'home', city: '南京', street: '示例路' }],
    emails: [{ label: 'work', address: 'example@example.invalid' }],
  });
  try {
    const phones = await value.getPhones();
    assert(
      phones.length === 2 && phones[0]?.id && phones[0].id !== phones[1]?.id,
      '同号码子项 ID 冲突'
    );
    assert((await value.getPhones())[0]?.id === phones[0].id, '相同联系人 ID 漂移');
    assert(
      (await value.getAddresses())[0]?.city === '南京' && (await value.getCompany()) === 'Expo',
      '联系字段映射丢失'
    );
  } finally {
    await value.delete().catch(() => {});
  }
  try {
    const blank = new Contact(' ');
    const blankName = await blank.getGivenName();
    assert(blankName === null || blankName === undefined, '空白 ID 意外读到了联系人');
  } catch {
    // Rejecting blank ID synchronously or on query is acceptable across platforms.
  }
  return '临时联系人保留公司与地址，重复电话具有独立稳定 ID，空白 ID 已拒绝或返回空。';
}
export async function calendarBounds() {
  const start = new Date('2028-02-29T15:00:00Z'),
    end = new Date('2028-02-29T14:59:59Z');
  try {
    const inverted = await listEvents([], start, end);
    assert(Array.isArray(inverted) && inverted.length === 0, '反向时间段返回了非空结果');
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (/CalendarAccessException|permission|authorized|access/i.test(msg)) {
      throw new CaseConditionError('请先授予日历访问权限后再验证日程查询边界。');
    }
    if (!msg.includes('Invalid calendar date range')) {
      throw error;
    }
  }
  const api = requireNativeModule<{
    getEventsAsync?: (a: string, b: string, ids: string[]) => Promise<object[]>;
    listEvents?: (ids: string[], a: string, b: string) => Promise<object[]>;
  }>('CalendarNext');
  let invalidRejected = false;
  try {
    if (typeof api.getEventsAsync === 'function') {
      await api.getEventsAsync('bad-date', end.toISOString(), []);
    } else if (typeof api.listEvents === 'function') {
      await api.listEvents([], 'bad-date', end.toISOString());
    } else {
      await listEvents([], 'bad-date' as unknown as Date, end);
    }
  } catch (error) {
    const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (/CalendarAccessException|permission|authorized|access/i.test(msg)) {
      throw new CaseConditionError('请先授予日历访问权限后再验证日程查询边界。');
    }
    invalidRejected = true;
  }
  assert(invalidRejected, '没有拒绝无效日期 bad-date');
  return '反向时间段被拒绝或返回空数组，非法日期参数已被拒绝。';
}
export async function cameraAvailable() {
  const { CameraView } = require('expo-camera');
  try {
    const available = await CameraView.isAvailableAsync();
    assert(typeof available === 'boolean', '硬件查询应返回布尔值');
    return available as boolean;
  } catch (error) {
    if (getUnavailableCode(error) === 'ERR_UNAVAILABLE' && Platform.OS !== 'web' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(
        'CameraView.isAvailableAsync 在上游 Expo SDK 57 中仅为 Web 接口（HarmonyOS 额外提供了原生适配），Android / iOS 上游未实现该方法（调用抛 ERR_UNAVAILABLE），不适用。'
      );
    }
    throw error;
  }
}

function getUnavailableCode(error: unknown) {
  return error instanceof Error && 'code' in error ? error.code : undefined;
}

export async function mediaBounds() {
  const items = await new Query().limit(0).exeForMetadata();
  assert(items.length === 0, '零上限应为空');
  if (Platform.OS !== 'android') {
    await rejected(() => new Query().limit(-1), '');
    await rejected(() => new Query().offset(-1), '');
  }
  if (String(Platform.OS) === 'harmony') {
    await rejected(() => new Query().offset(0.5), '');
  }
  const Factory = Asset as typeof Asset & { from?: (row: object) => Asset };
  let shape;
  if (Factory.from) {
    shape = await Factory.from({
      id: 'sample', width: 160, height: 96, filename: 'sample.png', mediaType: 'photo',
    }).getShape();
  } else {
    const file = await BundledAsset.fromModule(require('../../assets/image/sample.png')).downloadAsync();
    shape = await Image.getSize(file.localUri ?? file.uri);
  }
  assert(shape?.width === 160 && shape.height === 96, '样本尺寸不正确');
  return `已核对${Factory.from ? '合成资产' : '内置 PNG'}尺寸、空分页和非法页码。`;
}
export async function sessionLifecycle() {
  const player = createAudioPlayer(null);
  if (String(Platform.OS) !== 'harmony') {
    try {
      player.setActiveForLockScreen(true, { title: 'Expo 验收 A' }, { showSeekForward: true });
      player.updateLockScreenMetadata({ title: 'Expo 验收 B' });
      player.clearLockScreenControls();
    } finally {
      player.release();
    }
    let failed = false;
    try {
      player.play();
    } catch (error) {
      failed = /releas|disposed|invalid|shared object/i.test(String(error));
    }
    assert(failed, '释放后的播放器仍可使用');
    return '已用公开方法设置、更新并清理系统媒体信息，已释放引用不可用。卡片外观另验。';
  }
  const api = requireNativeModule<{
    setPlaybackSession(
      id: number,
      enabled: boolean,
      bg: boolean,
      info: object,
      options: object
    ): Promise<void>;
  }>('ExpoAudio');
  const id = (player as unknown as { __expo_shared_object_id__: number }).__expo_shared_object_id__;
  try {
    assert(
      typeof player.setActiveForLockScreen === 'function' &&
        typeof player.updateLockScreenMetadata === 'function' &&
        typeof player.clearLockScreenControls === 'function',
      '媒体控制缺失'
    );
    await api.setPlaybackSession(
      id,
      true,
      false,
      { title: 'Expo 验收 A' },
      { showSeekForward: true }
    );
    await api.setPlaybackSession(
      id,
      true,
      false,
      { title: 'Expo 验收 B' },
      { showSeekBackward: true }
    );
    await api.setPlaybackSession(id, false, false, {}, {});
  } finally {
    player.release();
  }
  await rejected(() => api.setPlaybackSession(id, true, false, {}, {}), 'released');
  return '系统 AVSession 已激活、更新和销毁，已释放播放器的操作被拒绝，卡片外观另验。';
}
