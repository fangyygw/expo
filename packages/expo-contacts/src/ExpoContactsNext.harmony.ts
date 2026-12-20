import { requireNativeModule, SharedObject } from 'expo-modules-core';
import type { ExpoContactsModule } from './ExpoContactsNext';

import type {
  ContactDate,
  NewEmail,
  ExistingEmail,
  NewPhone,
  ExistingPhone,
  NewAddress,
  ExistingAddress,
  NewRelation,
  ExistingRelation,
  NewUrlAddress,
  ExistingUrlAddress,
  NewDate,
  ExistingDate,
} from './types/Contact.types';
type Person = {
  id: string;
  fullName?: string;
  birthday?: ContactDate | null;
  givenName?: string | null;
  familyName?: string | null;
  middleName?: string | null;
  phoneticGivenName?: string | null;
  phoneticFamilyName?: string | null;
  phoneticMiddleName?: string | null;
  nickname?: string | null;
  prefix?: string | null;
  suffix?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  note?: string | null;
  image?: string | null;
  thumbnail?: string | null;
  emails?: ExistingEmail[];
  phones?: ExistingPhone[];
  addresses?: ExistingAddress[];
  relations?: ExistingRelation[];
  urlAddresses?: ExistingUrlAddress[];
  dates?: ExistingDate[];
};
type ListField = 'emails' | 'phones' | 'addresses' | 'relations' | 'urlAddresses' | 'dates';

function textOrNull(value?: string | null): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

// Contacts Kit returns rows without child IDs. Locate a row by its content and
// duplicate ordinal, never by a stale array index after an external edit.
function identify(person: Person): Person {
  const image = textOrNull(person.image);
  const out: Person = {
    ...person,
    givenName: textOrNull(person.givenName),
    familyName: textOrNull(person.familyName),
    middleName: textOrNull(person.middleName),
    phoneticGivenName: textOrNull(person.phoneticGivenName),
    phoneticFamilyName: textOrNull(person.phoneticFamilyName),
    phoneticMiddleName: textOrNull(person.phoneticMiddleName),
    nickname: textOrNull(person.nickname),
    prefix: textOrNull(person.prefix),
    suffix: textOrNull(person.suffix),
    company: textOrNull(person.company),
    jobTitle: textOrNull(person.jobTitle),
    note: textOrNull(person.note),
    image,
    thumbnail: textOrNull(person.thumbnail) ?? image,
  };
  for (const field of [
    'emails',
    'phones',
    'addresses',
    'relations',
    'urlAddresses',
    'dates',
  ] as const) {
    const list = person[field];
    if (!list) continue;
    const seen = new Map<string, number>();
    const rows = list.map((item) => {
      const text = JSON.stringify([
        person.id,
        field,
        Object.entries(item)
          .filter(([key]) => key !== 'id')
          .sort(([a], [b]) => a.localeCompare(b)),
      ]);
      let a = 0x811c9dc5,
        b = 0x9e3779b9;
      for (let i = 0; i < text.length; i++) {
        a = Math.imul(a ^ text.charCodeAt(i), 16777619);
        b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995);
      }
      const key = (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
      const index = seen.get(key) ?? 0;
      seen.set(key, index + 1);
      return { ...item, id: key + '-' + index };
    });
    Object.assign(out, { [field]: rows });
  }
  return out;
}
interface Query {
  name?: string;
  id?: string;
  limit?: number;
  offset?: number;
  sortOrder?: string;
}
const native = requireNativeModule<
  ExpoContactsModule & {
    getContactsAsync(opts: object): Promise<{ data: Person[]; total: number }>;
    presentContactPickerAsync(): Promise<Person | null>;
    selectContacts(): Promise<Person[]>;
    presentCreateFormAsync(input?: object): Promise<boolean>;
    editWithFormAsync(id: string): Promise<boolean>;
    addContactAsync(input: object): Promise<string>;
    updateContactAsync(input: object): Promise<string>;
    removeContactAsync(id: string): Promise<boolean>;
  }
>('ExpoContactsNext');
class Contact extends SharedObject {
  private snapshot?: Person;
  constructor(readonly id: string) {
    super();
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('Expected a contact ID');
  }
  static from(record: Person) {
    const item = new this(record.id);
    item.snapshot = record;
    return item;
  }
  static async getAll(options: Query = {}) {
    return (await this.getAllDetails([], options)).map((item) => this.from(item));
  }
  static async getAllDetails(fields: string[], options: Query = {}) {
    if (options.limit === 0) return [];
    const { data } = await native.getContactsAsync({
      ...options,
      pageSize: options.limit,
      pageOffset: options.offset,
    });
    return data.map((row) => (fields.length ? select(identify(row), fields) : identify(row)));
  }
  static async getCount() {
    return (await native.getContactsAsync({ pageSize: 1 })).total;
  }
  static async hasAny() {
    return (await this.getCount()) > 0;
  }
  static async create(input: object) {
    return new this(await native.addContactAsync(input));
  }
  static async presentCreateForm(input?: object) {
    return await native.presentCreateFormAsync(input);
  }
  static async presentPicker() {
    const selected = await native.presentContactPickerAsync();
    return selected ? this.from(selected) : null;
  }
  static async presentAccessPicker() {
    return (await native.selectContacts()).map((row) => this.from(row));
  }
  async editWithForm() {
    const saved = await native.editWithFormAsync(this.id);
    if (saved) this.snapshot = undefined;
    return saved;
  }
  async getDetails(fields?: string[]) {
    const row = this.snapshot ?? (await native.getContactsAsync({ id: this.id })).data[0];
    if (!row) throw new Error('Contact not found');
    return fields?.length ? select(identify(row), fields) : identify(row);
  }
  async getFullName() {
    return (await this.getDetails()).fullName ?? '';
  }
  async getGivenName() {
    return textOrNull((await this.getDetails()).givenName);
  }
  async setGivenName(value: string | null) {
    await this.patch({ givenName: value });
    return true;
  }
  async getFamilyName() {
    return textOrNull((await this.getDetails()).familyName);
  }
  async setFamilyName(value: string | null) {
    await this.patch({ familyName: value });
    return true;
  }
  async getMiddleName() {
    return textOrNull((await this.getDetails()).middleName);
  }
  async setMiddleName(value: string | null) {
    await this.patch({ middleName: value });
    return true;
  }
  async getPhoneticGivenName() {
    return textOrNull((await this.getDetails()).phoneticGivenName);
  }
  async setPhoneticGivenName(value: string | null) {
    await this.patch({ phoneticGivenName: value });
    return true;
  }
  async getPhoneticFamilyName() {
    return textOrNull((await this.getDetails()).phoneticFamilyName);
  }
  async setPhoneticFamilyName(value: string | null) {
    await this.patch({ phoneticFamilyName: value });
    return true;
  }
  async getPhoneticMiddleName() {
    return textOrNull((await this.getDetails()).phoneticMiddleName);
  }
  async setPhoneticMiddleName(value: string | null) {
    await this.patch({ phoneticMiddleName: value });
    return true;
  }
  async getNickname() {
    return textOrNull((await this.getDetails()).nickname);
  }
  async setNickname(value: string | null) {
    await this.patch({ nickname: value });
    return true;
  }
  async getPrefix() {
    return textOrNull((await this.getDetails()).prefix);
  }
  async setPrefix(value: string | null) {
    await this.patch({ prefix: value });
    return true;
  }
  async getSuffix() {
    return textOrNull((await this.getDetails()).suffix);
  }
  async setSuffix(value: string | null) {
    await this.patch({ suffix: value });
    return true;
  }
  async getCompany() {
    return textOrNull((await this.getDetails()).company);
  }
  async setCompany(value: string | null) {
    await this.patch({ company: value });
    return true;
  }
  async getJobTitle() {
    return textOrNull((await this.getDetails()).jobTitle);
  }
  async setJobTitle(value: string | null) {
    await this.patch({ jobTitle: value });
    return true;
  }
  async getNote() {
    return textOrNull((await this.getDetails()).note);
  }
  async setNote(value: string | null) {
    await this.patch({ note: value });
    return true;
  }
  async getImage() {
    return textOrNull((await this.getDetails()).image);
  }
  async setImage(value: string | null) {
    await this.patch({ image: value });
    return true;
  }
  async getThumbnail() {
    return textOrNull((await this.getDetails()).thumbnail);
  }
  async getBirthday() {
    return (await this.getDetails()).birthday ?? null;
  }
  async setBirthday(value: ContactDate | null) {
    await this.patch({ birthday: value });
    return true;
  }
  private async change(field: ListField, op: 'add' | 'delete' | 'update', value: object | string) {
    this.snapshot = undefined;
    const before = (await this.getDetails())[field] ?? [];
    const id = typeof value === 'string' ? value : 'id' in value ? value.id : undefined;
    const index = before.findIndex((item) => item.id === id);
    if (op !== 'add' && index < 0) throw new Error('Contact detail changed or was removed');
    const rows: object[] = [...before];
    if (op === 'delete') rows.splice(index, 1);
    else if (typeof value === 'object') {
      if (op === 'update') rows[index] = { ...rows[index], ...value };
      else rows.push(value);
    }
    await this.patch({ [field]: rows });
    if (op === 'add') {
      const after = (await this.getDetails())[field] ?? [];
      const created = after.find((item) => !before.some((old) => old.id === item.id));
      if (!created) throw new Error('Contact detail was not saved');
      return created.id;
    }
    return undefined;
  }
  async getEmails() {
    return (await this.getDetails()).emails ?? [];
  }
  async addEmail(item: NewEmail) {
    return (await this.change('emails', 'add', item))!;
  }
  async updateEmail(item: ExistingEmail) {
    await this.change('emails', 'update', item);
  }
  async deleteEmail(item: ExistingEmail | string) {
    await this.change('emails', 'delete', item);
  }
  async getPhones() {
    return (await this.getDetails()).phones ?? [];
  }
  async addPhone(item: NewPhone) {
    return (await this.change('phones', 'add', item))!;
  }
  async updatePhone(item: ExistingPhone) {
    await this.change('phones', 'update', item);
  }
  async deletePhone(item: ExistingPhone | string) {
    await this.change('phones', 'delete', item);
  }
  async getAddresses() {
    return (await this.getDetails()).addresses ?? [];
  }
  async addAddress(item: NewAddress) {
    return (await this.change('addresses', 'add', item))!;
  }
  async updateAddress(item: ExistingAddress) {
    await this.change('addresses', 'update', item);
  }
  async deleteAddress(item: ExistingAddress | string) {
    await this.change('addresses', 'delete', item);
  }
  async getRelations() {
    return (await this.getDetails()).relations ?? [];
  }
  async addRelation(item: NewRelation) {
    return (await this.change('relations', 'add', item))!;
  }
  async updateRelation(item: ExistingRelation) {
    await this.change('relations', 'update', item);
  }
  async deleteRelation(item: ExistingRelation | string) {
    await this.change('relations', 'delete', item);
  }
  async getUrlAddresses() {
    return (await this.getDetails()).urlAddresses ?? [];
  }
  async addUrlAddress(item: NewUrlAddress) {
    return (await this.change('urlAddresses', 'add', item))!;
  }
  async updateUrlAddress(item: ExistingUrlAddress) {
    await this.change('urlAddresses', 'update', item);
  }
  async deleteUrlAddress(item: ExistingUrlAddress | string) {
    await this.change('urlAddresses', 'delete', item);
  }
  async getDates() {
    return (await this.getDetails()).dates ?? [];
  }
  async addDate(item: NewDate) {
    return (await this.change('dates', 'add', item))!;
  }
  async updateDate(item: ExistingDate) {
    await this.change('dates', 'update', item);
  }
  async deleteDate(item: ExistingDate | string) {
    await this.change('dates', 'delete', item);
  }
  async update(input: object) {
    return this.patch({
      givenName: null,
      familyName: null,
      middleName: null,
      nickname: null,
      prefix: null,
      suffix: null,
      phoneticGivenName: null,
      phoneticFamilyName: null,
      phoneticMiddleName: null,
      company: null,
      jobTitle: null,
      note: null,
      image: null,
      birthday: null,
      dates: [],
      addresses: [],
      relations: [],
      urlAddresses: [],
      emails: [],
      phones: [],
      ...input,
    });
  }
  async patch(input: object) {
    await native.updateContactAsync({ ...input, id: this.id });
    this.snapshot = undefined;
  }
  async delete() {
    await native.removeContactAsync(this.id);
    this.snapshot = undefined;
  }
}
function select(row: Person, fields: string[]): Person {
  return {
    id: row.id,
    ...Object.fromEntries(Object.entries(row).filter(([key]) => fields.includes(key))),
  };
}
export default Object.assign(native, { Contact });
