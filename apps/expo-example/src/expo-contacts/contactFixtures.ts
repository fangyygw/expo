import { Asset } from 'expo-asset';
import { Contact, Container, Group, getPermissionsAsync, type ContactsPermissionResponse } from 'expo-contacts';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function checkPermission(value: ContactsPermissionResponse) {
  assertResult(['granted', 'denied', 'undetermined'].includes(value.status) &&
    value.granted === (value.status === 'granted') && typeof value.canAskAgain === 'boolean', '通讯录权限字段无效。');
  return JSON.stringify(value);
}

async function requireContacts() {
  if (!(await getPermissionsAsync()).granted) throw new CaseConditionError('请先授予通讯录访问权限。');
}

export async function requireIosContacts() {
  if (Platform.OS !== 'ios') throw new CaseConditionError('此通讯录账户或分组接口仅 iOS 支持。');
  await requireContacts();
}

export async function withContact(run: (contact: Contact, name: string, markDeleted: () => void) => Promise<string>) {
  await requireContacts();
  const name = 'ExpoTest' + Date.now() + Math.random().toString(36).slice(2, 6);
  const contact = await Contact.create({ givenName: name });
  let deleted = false;
  try {
    return await run(contact, name, () => { deleted = true; });
  } finally {
    if (!deleted) await contact.delete();
  }
}

export function requireMember(contact: Contact, name: string) {
  if (typeof (contact as unknown as Record<string, unknown>)[name] !== 'function') {
    throw new CaseConditionError('当前原生联系人对象没有提供 ' + name + '。');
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
    return await run(group, name, () => { deleted = true; });
  } finally {
    if (!deleted) await group.delete();
  }
}
