import { Asset } from 'expo-asset';
import { Contact, Container, Group, getPermissionsAsync, type ContactsPermissionResponse } from 'expo-contacts';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function checkPermission(value: ContactsPermissionResponse) {
  assertResult(
    ['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean',
    '通讯录权限字段无效。'
  );
  return (
    'status=' +
    value.status +
    '，granted=' +
    value.granted +
    '，canAskAgain=' +
    value.canAskAgain +
    (value.accessPrivileges ? '，accessPrivileges=' + value.accessPrivileges : '')
  );
}

export function isHarmony() {
  return (Platform.OS as string) === 'harmony';
}

async function requireContacts() {
  if (!(await getPermissionsAsync()).granted) {
    throw new CaseConditionError(
      isHarmony()
        ? '请先授予通讯录访问权限（HarmonyOS 读写系统通讯录需配置并授予 READ_CONTACTS / WRITE_CONTACTS 受限权限）。'
        : '请先授予通讯录访问权限。'
    );
  }
}

export async function requireIosContacts() {
  if (Platform.OS !== 'ios') {
    throw new CaseConditionError(`该通讯录账户或分组接口（Container / Group）为 iOS 平台特有，当前平台（${Platform.OS}）不适用。`);
  }
  await requireContacts();
}

export function requireHarmonyUnsupported(reason: string) {
  if (isHarmony()) {
    throw new CaseConditionError(reason);
  }
}

export async function withContact(run: (contact: Contact, name: string, markDeleted: () => void) => Promise<string>) {
  await requireContacts();
  const name = 'ExpoTest' + Date.now() + Math.random().toString(36).slice(2, 6);
  const contact = await Contact.create({ givenName: name });
  let deleted = false;
  try {
    return await run(contact, name, () => {
      deleted = true;
    });
  } finally {
    if (!deleted) {
      try {
        await contact.delete();
      } catch {
        // Best-effort cleanup if contact was already removed
      }
    }
  }
}

export function requireMember(contact: Contact, name: string) {
  if (typeof (contact as unknown as Record<string, unknown>)[name] !== 'function') {
    throw new CaseConditionError('当前原生联系人对象没有提供 ' + name + '。');
  }
}

export function setterSucceeded(changed: unknown): boolean {
  // Upstream iOS ContactsNextModule registers set* as Void (undefined), while Android/HarmonyOS return boolean.
  return changed === undefined || changed === true;
}

export function rethrowContactNotesRestricted(error: unknown): void {
  const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  if (/ContactNotesNotAccessibleException|com\.apple\.developer\.contacts\.notes/i.test(msg)) {
    throw new CaseConditionError(
      'iOS 13+ 读写联系人备注（note）需向 Apple 申请受限签名权限 com.apple.developer.contacts.notes，当前开发包未配置该受限权限。'
    );
  }
}

export function fieldMatches(actual: unknown, sample: unknown): boolean {
  if (sample && typeof sample === 'object') {
    if (!actual || typeof actual !== 'object') return false;
    const columns = actual as Record<string, unknown>;
    return Object.entries(sample).every(([key, value]) => fieldMatches(columns[key], value));
  }
  return actual === sample;
}

export async function contactImage() {
  const { localUri } = await Asset.fromModule(require('../../assets/image/sample.png')).downloadAsync();
  assertResult(localUri, '内置图片未下载。');
  return localUri;
}

export async function readDefaultContainer() {
  const value = await Container.getDefault();
  if (!value) throw new CaseConditionError('设备没有默认联系人账户。');
  return value;
}

export async function withGroup(run: (group: Group, name: string, markDeleted: () => void) => Promise<string>) {
  const name = 'ExpoDemoGroup-' + Date.now();
  const group = await Group.create(name);
  let deleted = false;
  try {
    return await run(group, name, () => {
      deleted = true;
    });
  } finally {
    if (!deleted) {
      try {
        await group.delete();
      } catch {
        // Best-effort cleanup if group was already removed
      }
    }
  }
}
