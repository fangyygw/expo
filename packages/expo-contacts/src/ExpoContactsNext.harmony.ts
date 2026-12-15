import { requireNativeModule, SharedObject } from 'expo-modules-core';
import type { ExpoContactsModule } from './ExpoContactsNext';

type Person = {
  id: string;
  givenName?: string;
  familyName?: string;
  fullName?: string;
  emails?: object[];
  phones?: object[];
};
interface Query {
  name?: string;
  id?: string;
  limit?: number;
  offset?: number;
}
const native = requireNativeModule<
  ExpoContactsModule & {
    getContactsAsync(opts: object): Promise<{ data: Person[]; total: number }>;
    presentContactPickerAsync(): Promise<Person | null>;
    selectContacts(): Promise<Person[]>;
    addContactAsync(input: object): Promise<string>;
    updateContactAsync(input: object): Promise<string>;
    removeContactAsync(id: string): Promise<boolean>;
  }
>('ExpoContactsNext');
class Contact extends SharedObject {
  private snapshot?: Person;
  constructor(readonly id: string) {
    super();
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
    const { data } = await native.getContactsAsync({
      ...options,
      pageSize: options.limit,
      pageOffset: options.offset,
    });
    return fields.length ? data.map((row) => select(row, fields)) : data;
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
  static async presentPicker() {
    const selected = await native.presentContactPickerAsync();
    return selected ? this.from(selected) : null;
  }
  static async presentAccessPicker() {
    return (await native.selectContacts()).map((row) => this.from(row));
  }
  async getDetails(fields?: string[]) {
    const row = this.snapshot ?? (await native.getContactsAsync({ id: this.id })).data[0];
    if (!row) throw new Error('Contact not found');
    return fields?.length ? select(row, fields) : row;
  }
  async getGivenName() {
    return (await this.getDetails()).givenName;
  }
  async getFamilyName() {
    return (await this.getDetails()).familyName;
  }
  async getFullName() {
    return (await this.getDetails()).fullName;
  }
  async getEmails() {
    return (await this.getDetails()).emails ?? [];
  }
  async getPhones() {
    return (await this.getDetails()).phones ?? [];
  }
  async setGivenName(givenName: string) {
    await this.patch({ givenName });
  }
  async setFamilyName(familyName: string) {
    await this.patch({ familyName });
  }
  async update(input: object) {
    return this.patch(input);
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
