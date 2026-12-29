import { bundleManager, Permissions } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { contact } from '@kit.ContactsKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

const CONTACT_DATE_PATTERN = new RegExp('^(\\d{4}|-)-(\\d{1,2})-(\\d{1,2})$');
const ERR_USER_CANCELED = 16700103;
const EVENT_CUSTOM_LABEL: number = 0;
const EVENT_BIRTHDAY: number = 3;

function createEmptyContact(): contact.Contact {
  const entry: contact.Contact = {};
  return entry;
}

interface CodedNativeError {
  code?: number;
  message?: string;
}

function isUserCanceled(error: Object): boolean {
  const err = error as CodedNativeError;
  return err.code === ERR_USER_CANCELED;
}

function errorMessage(error: Object, fallback: string): string {
  const err = error as CodedNativeError;
  return err.message ? err.message : fallback;
}

export function optionalText(value?: string | null): string | undefined {
  return value && value.length > 0 ? value : undefined;
}

export interface PhoneInput {
  id?: string;
  number: string;
  label?: string;
}

export interface EmailInput {
  id?: string;
  address?: string;
  email?: string;
  label?: string;
}

export interface AddressInput {
  id?: string;
  street?: string;
  city?: string;
  state?: string;
  postcode?: string;
  postalCode?: string;
  region?: string;
  country?: string;
  neighborhood?: string;
  pobox?: string;
  label?: string;
  formatted?: string;
}

export interface ImAddressInput {
  id?: string;
  username?: string;
  service?: string;
  imAddress?: string;
  label?: string;
}

export interface LinkInput {
  id?: string;
  url: string;
}

export interface RelationInput {
  id?: string;
  name: string;
  label?: string;
}

export interface ContactDateInput {
  year?: number;
  month: number;
  day: number;
}

export interface DateRowInput {
  id?: string;
  date: ContactDateInput;
  label?: string;
}

export interface PersonInput {
  id?: string;
  givenName?: string | null;
  familyName?: string | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  middleName?: string | null;
  nickname?: string | null;
  prefix?: string | null;
  namePrefix?: string | null;
  suffix?: string | null;
  nameSuffix?: string | null;
  phoneticGivenName?: string | null;
  phoneticFirstName?: string | null;
  phoneticFamilyName?: string | null;
  phoneticLastName?: string | null;
  phoneticMiddleName?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  note?: string | null;
  image?: string | null;
  thumbnail?: string | null;
  birthday?: ContactDateInput | null;
  dates?: DateRowInput[];
  addresses?: AddressInput[];
  imAddresses?: ImAddressInput[];
  relations?: RelationInput[];
  relationships?: RelationInput[];
  urlAddresses?: LinkInput[];
  emails?: EmailInput[];
  phones?: PhoneInput[];
  phoneNumbers?: PhoneInput[];
}

export class Phone {
  public number: string;
  public label: string;
  constructor(item: contact.PhoneNumber) {
    this.number = item.phoneNumber;
    this.label = item.labelName ?? 'mobile';
  }
}
export class Email {
  public address: string;
  public email: string;
  public label: string;
  constructor(item: contact.Email) {
    this.email = item.email;
    this.address = item.email;
    this.label = item.labelName ?? 'other';
  }
}
export class Address {
  public street?: string;
  public city?: string;
  public state?: string;
  public postcode?: string;
  public postalCode?: string;
  public region?: string;
  public country?: string;
  public neighborhood?: string;
  public pobox?: string;
  public label?: string;
  public formatted?: string;
  constructor(item: contact.PostalAddress) {
    this.street = item.street;
    this.city = item.city;
    this.state = item.region;
    this.region = item.region;
    this.postcode = item.postcode;
    this.postalCode = item.postcode;
    this.country = item.country;
    this.neighborhood = item.neighborhood;
    this.pobox = item.pobox;
    this.label = item.labelName;
    this.formatted = item.postalAddress;
  }
}
export class ImAddress {
  public username: string;
  public service?: string;
  public label?: string;
  constructor(item: contact.ImAddress) {
    this.username = item.imAddress;
    this.service = item.labelName;
    this.label = item.labelName;
  }
}
export class Link {
  public url: string;
  constructor(url: string) {
    this.url = url;
  }
}
export class Relation {
  public name: string;
  public label?: string;
  constructor(row: contact.Relation) {
    this.name = row.relationName;
    this.label = row.labelName;
  }
}
export class ContactDate implements ContactDateInput {
  public year?: number;
  public month: number;
  public day: number;
  constructor(value: string) {
    const parts = CONTACT_DATE_PATTERN.exec(value);
    this.year = parts && parts[1] !== '-' ? Number(parts[1]) : undefined;
    this.month = parts ? Number(parts[2]) : 0;
    this.day = parts ? Number(parts[3]) : 0;
  }
}
export class DateRow {
  public date: ContactDate;
  public label?: string;
  constructor(event: contact.Event) {
    this.date = new ContactDate(event.eventDate);
    this.label = event.labelName;
  }
}

function eventDate(value: ContactDateInput, birthday: boolean, label?: string): contact.Event {
  if (
    !value ||
    !Number.isInteger(value.day) ||
    !Number.isInteger(value.month) ||
    value.month < 1 ||
    value.month > 12 ||
    value.day < 1 ||
    (value.year !== undefined && (!Number.isInteger(value.year) || value.year < 100 || value.year > 9999)) ||
    value.day > new Date(Date.UTC(value.year ?? 2000, value.month, 0)).getUTCDate()
  ) {
    throw new ExpoError('ERR_CONTACT_DATE', 'Invalid contact date');
  }
  const year = value.year === undefined ? '-' : String(value.year).padStart(4, '0');
  const formattedDate =
    year + '-' + String(value.month).padStart(2, '0') + '-' + String(value.day).padStart(2, '0');
  const event: contact.Event = {
    eventDate: formattedDate,
    labelId: birthday ? EVENT_BIRTHDAY : EVENT_CUSTOM_LABEL,
  };
  if (!birthday) {
    event.labelName = label ?? 'other';
  }
  return event;
}

export class Person {
  public id: string;
  public givenName: string;
  public familyName: string;
  public fullName: string;
  public firstName: string;
  public lastName: string;
  public name: string;
  public middleName?: string;
  public nickname?: string;
  public prefix?: string;
  public namePrefix?: string;
  public suffix?: string;
  public nameSuffix?: string;
  public phoneticGivenName?: string;
  public phoneticFirstName?: string;
  public phoneticFamilyName?: string;
  public phoneticLastName?: string;
  public phoneticMiddleName?: string;
  public company?: string;
  public jobTitle?: string;
  public note?: string;
  public image?: string;
  public thumbnail?: string;
  public imageAvailable: boolean;
  public birthday?: ContactDate;
  public dates: DateRow[];
  public addresses?: Address[];
  public imAddresses?: ImAddress[];
  public relations?: Relation[];
  public relationships?: Relation[];
  public urlAddresses?: Link[];
  public emails: Email[];
  public phones: Phone[];
  public phoneNumbers: Phone[];
  public contactType: string = 'person';

  constructor(value: contact.Contact) {
    this.id = value.key || (value.id !== undefined && value.id !== null ? String(value.id) : '');
    this.givenName = value.name?.givenName ?? '';
    this.familyName = value.name?.familyName ?? '';
    this.fullName = value.name?.fullName ?? '';
    this.middleName = optionalText(value.name?.middleName);
    this.nickname = optionalText(value.nickName?.nickName);
    this.prefix = optionalText(value.name?.namePrefix);
    this.namePrefix = this.prefix;
    this.suffix = optionalText(value.name?.nameSuffix);
    this.nameSuffix = this.suffix;
    this.phoneticGivenName = optionalText(value.name?.givenNamePhonetic);
    this.phoneticFirstName = this.phoneticGivenName;
    this.phoneticMiddleName = optionalText(value.name?.middleNamePhonetic);
    this.phoneticFamilyName = optionalText(value.name?.familyNamePhonetic);
    this.phoneticLastName = this.phoneticFamilyName;
    this.company = optionalText(value.organization?.name);
    this.jobTitle = optionalText(value.organization?.title);
    this.note = optionalText(value.note?.noteContent);
    this.image = optionalText(value.portrait?.uri);
    this.thumbnail = this.image;
    this.imageAvailable = this.image !== undefined;
    const events = value.events ?? [];
    const birthday = events.find((event: contact.Event) => event.labelId === EVENT_BIRTHDAY);
    if (birthday) {
      this.birthday = new ContactDate(birthday.eventDate);
    }
    this.dates = events
      .filter((event: contact.Event) => event.labelId !== EVENT_BIRTHDAY)
      .map((event: contact.Event) => new DateRow(event));
    this.addresses = (value.postalAddresses ?? []).map((row: contact.PostalAddress) => new Address(row));
    this.imAddresses = (value.imAddresses ?? []).map((row: contact.ImAddress) => new ImAddress(row));
    this.relations = (value.relations ?? []).map((row: contact.Relation) => new Relation(row));
    this.relationships = this.relations;
    this.urlAddresses = (value.websites ?? []).map((row: contact.Website) => new Link(row.website));
    this.firstName = this.givenName;
    this.lastName = this.familyName;
    this.name = this.fullName;
    this.emails = (value.emails ?? []).map((email: contact.Email) => new Email(email));
    this.phones = (value.phoneNumbers ?? []).map((phone: contact.PhoneNumber) => new Phone(phone));
    this.phoneNumbers = this.phones;
  }
}

export class Page {
  public data: Person[] = [];
  public hasNextPage: boolean = false;
  public hasPreviousPage: boolean = false;
  public total: number = 0;
}

export class Query {
  public pageOffset?: number;
  public pageSize?: number;
  public offset?: number;
  public limit?: number;
  public name?: string;
  public id?: Object;
  public sort?: string;
  public sortOrder?: string;
  public fields?: string[];
}

interface LegacyImageRecord {
  uri: string;
}

interface LegacyRawInput {
  id?: string;
  givenName?: string | null;
  familyName?: string | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  middleName?: string | null;
  nickname?: string | null;
  prefix?: string | null;
  namePrefix?: string | null;
  suffix?: string | null;
  nameSuffix?: string | null;
  phoneticGivenName?: string | null;
  phoneticFirstName?: string | null;
  phoneticFamilyName?: string | null;
  phoneticLastName?: string | null;
  phoneticMiddleName?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  note?: string | null;
  image?: Object | null;
  thumbnail?: Object | null;
  birthday?: ContactDateInput | null;
  dates?: DateRowInput[];
  addresses?: AddressInput[];
  imAddresses?: ImAddressInput[];
  relations?: RelationInput[];
  relationships?: RelationInput[];
  urlAddresses?: LinkInput[];
  emails?: EmailInput[];
  phones?: PhoneInput[];
  phoneNumbers?: PhoneInput[];
}

function fromLegacyInput(raw?: Object | null): PersonInput {
  const src = (raw ?? {}) as LegacyRawInput;
  const out: PersonInput = {
    id: src.id,
    givenName: src.givenName,
    familyName: src.familyName,
    fullName: src.fullName,
    firstName: src.firstName,
    lastName: src.lastName,
    name: src.name,
    middleName: src.middleName,
    nickname: src.nickname,
    prefix: src.prefix,
    namePrefix: src.namePrefix,
    suffix: src.suffix,
    nameSuffix: src.nameSuffix,
    phoneticGivenName: src.phoneticGivenName,
    phoneticFirstName: src.phoneticFirstName,
    phoneticFamilyName: src.phoneticFamilyName,
    phoneticLastName: src.phoneticLastName,
    phoneticMiddleName: src.phoneticMiddleName,
    company: src.company,
    jobTitle: src.jobTitle,
    note: src.note,
    addresses: src.addresses,
    imAddresses: src.imAddresses,
    relations: src.relations,
    relationships: src.relationships,
    urlAddresses: src.urlAddresses,
    emails: src.emails,
    phones: src.phones,
    phoneNumbers: src.phoneNumbers,
  };
  if (src.image !== undefined) {
    if (src.image === null) {
      out.image = null;
    } else if (typeof src.image === 'string') {
      out.image = src.image as string;
    } else {
      const imgObj = src.image as LegacyImageRecord;
      out.image = typeof imgObj.uri === 'string' ? imgObj.uri : null;
    }
  }
  if (src.birthday !== undefined) {
    if (src.birthday === null) {
      out.birthday = null;
    } else {
      const b: ContactDateInput = {
        year: src.birthday.year,
        month: src.birthday.month + 1,
        day: src.birthday.day,
      };
      out.birthday = b;
    }
  }
  if (src.dates !== undefined) {
    out.dates = src.dates.map((row: DateRowInput) => {
      const nextDate: ContactDateInput = {
        year: row.date.year,
        month: row.date.month + 1,
        day: row.date.day,
      };
      const nextRow: DateRowInput = { id: row.id, label: row.label, date: nextDate };
      return nextRow;
    });
  }
  return out;
}

function toLegacyDate(d: ContactDate): ContactDateInput {
  const out: ContactDateInput = { month: d.month - 1, day: d.day };
  if (d.year !== undefined) {
    out.year = d.year;
  }
  return out;
}

function toLegacyPerson(p: Person, fields?: string[]): Record<string, Object | null> {
  const filter = Array.isArray(fields) && fields.length > 0 ? fields : null;
  const wants = (key: string): boolean => filter === null || filter.includes(key);
  const out: Record<string, Object | null> = {};
  out['id'] = p.id;
  out['name'] = p.name;
  out['contactType'] = p.contactType;
  if (wants('firstName') || wants('givenName')) {
    out['firstName'] = p.firstName;
  }
  if (wants('lastName') || wants('familyName')) {
    out['lastName'] = p.lastName;
  }
  if (wants('middleName') && p.middleName !== undefined) {
    out['middleName'] = p.middleName;
  }
  if (wants('nickname') && p.nickname !== undefined) {
    out['nickname'] = p.nickname;
  }
  if (wants('namePrefix') && p.namePrefix !== undefined) {
    out['namePrefix'] = p.namePrefix;
  }
  if (wants('nameSuffix') && p.nameSuffix !== undefined) {
    out['nameSuffix'] = p.nameSuffix;
  }
  if (wants('phoneticFirstName') && p.phoneticFirstName !== undefined) {
    out['phoneticFirstName'] = p.phoneticFirstName;
  }
  if (wants('phoneticMiddleName') && p.phoneticMiddleName !== undefined) {
    out['phoneticMiddleName'] = p.phoneticMiddleName;
  }
  if (wants('phoneticLastName') && p.phoneticLastName !== undefined) {
    out['phoneticLastName'] = p.phoneticLastName;
  }
  if (wants('company') && p.company !== undefined) {
    out['company'] = p.company;
  }
  if (wants('jobTitle') && p.jobTitle !== undefined) {
    out['jobTitle'] = p.jobTitle;
  }
  if (wants('note') && p.note !== undefined) {
    out['note'] = p.note;
  }
  if (wants('imageAvailable')) {
    out['imageAvailable'] = p.imageAvailable;
  }
  if (wants('image') && p.image !== undefined) {
    const img: LegacyImageRecord = { uri: p.image };
    out['image'] = img;
  }
  if (wants('rawImage') && p.image !== undefined) {
    const img: LegacyImageRecord = { uri: p.image };
    out['rawImage'] = img;
  }
  if (wants('birthday') && p.birthday !== undefined) {
    out['birthday'] = toLegacyDate(p.birthday);
  }
  if (wants('dates')) {
    out['dates'] = p.dates.map((row: DateRow) => {
      const converted: DateRowInput = { date: toLegacyDate(row.date), label: row.label };
      return converted;
    });
  }
  if (wants('addresses')) {
    out['addresses'] = p.addresses ?? [];
  }
  if (wants('instantMessageAddresses')) {
    out['instantMessageAddresses'] = p.imAddresses ?? [];
  }
  if (wants('relationships')) {
    out['relationships'] = p.relationships ?? [];
  }
  if (wants('urlAddresses')) {
    out['urlAddresses'] = p.urlAddresses ?? [];
  }
  if (wants('emails')) {
    out['emails'] = p.emails;
  }
  if (wants('phoneNumbers')) {
    out['phoneNumbers'] = p.phoneNumbers;
  }
  return out;
}

function wrapContactsError(error: Object, fallback: string): ExpoError {
  if (error instanceof ExpoError) {
    return error;
  }
  const err = error as BusinessError;
  const msg = err && typeof err.message === 'string' && err.message.length > 0 ? err.message : fallback;
  return new ExpoError('ERR_CONTACTS', msg);
}

function matchesId(entry: contact.Contact, idFilter?: Object): boolean {
  if (idFilter === undefined || idFilter === null) {
    return true;
  }
  const entryId = String(entry.id);
  if (Array.isArray(idFilter)) {
    const list = idFilter as string[];
    return list.some((target: string) => entry.key === target || entryId === target);
  }
  const target = String(idFilter);
  return entry.key === target || entryId === target;
}

function assign(person: PersonInput, record: contact.Contact): contact.ContactAttributes {
  const fields: contact.ContactAttributes = { attributes: [] };
  if (person.dates !== undefined || person.birthday !== undefined) {
    const old = record.events ?? [];
    const dates = person.dates !== undefined
      ? person.dates.map((row: DateRowInput) => eventDate(row.date, false, row.label))
      : old.filter((event: contact.Event) => event.labelId !== EVENT_BIRTHDAY);
    const birthdays = person.birthday === undefined
      ? old.filter((event: contact.Event) => event.labelId === EVENT_BIRTHDAY)
      : (person.birthday ? [eventDate(person.birthday, true)] : []);
    record.events = dates.concat(birthdays);
    fields.attributes.push(contact.Attribute.ATTR_CONTACT_EVENT);
  }
  const hasPrefix = person.prefix !== undefined || person.namePrefix !== undefined;
  const hasSuffix = person.suffix !== undefined || person.nameSuffix !== undefined;
  const hasPhoneticGiven = person.phoneticGivenName !== undefined || person.phoneticFirstName !== undefined;
  const hasPhoneticFamily = person.phoneticFamilyName !== undefined || person.phoneticLastName !== undefined;
  if (
    person.givenName !== undefined ||
    person.firstName !== undefined ||
    person.familyName !== undefined ||
    person.lastName !== undefined ||
    person.middleName !== undefined ||
    person.name !== undefined ||
    person.fullName !== undefined ||
    hasPrefix ||
    hasSuffix ||
    hasPhoneticGiven ||
    hasPhoneticFamily ||
    person.phoneticMiddleName !== undefined
  ) {
    const fallbackName: contact.Name = { fullName: '' };
    const name: contact.Name = record.name ?? fallbackName;
    if (person.givenName !== undefined || person.firstName !== undefined) {
      name.givenName = person.givenName ?? person.firstName ?? '';
    }
    if (person.familyName !== undefined || person.lastName !== undefined) {
      name.familyName = person.familyName ?? person.lastName ?? '';
    }
    if (person.middleName !== undefined) {
      name.middleName = person.middleName ?? '';
    }
    if (hasPrefix) {
      name.namePrefix = person.prefix ?? person.namePrefix ?? '';
    }
    if (hasSuffix) {
      name.nameSuffix = person.suffix ?? person.nameSuffix ?? '';
    }
    if (hasPhoneticGiven) {
      name.givenNamePhonetic = person.phoneticGivenName ?? person.phoneticFirstName ?? '';
    }
    if (person.phoneticMiddleName !== undefined) {
      name.middleNamePhonetic = person.phoneticMiddleName ?? '';
    }
    if (hasPhoneticFamily) {
      name.familyNamePhonetic = person.phoneticFamilyName ?? person.phoneticLastName ?? '';
    }
    const composed = [name.givenName ?? '', name.middleName ?? '', name.familyName ?? '']
      .filter((v: string) => !!v)
      .join(' ');
    name.fullName = person.fullName ?? person.name ?? composed;
    record.name = name;
    fields.attributes.push(contact.Attribute.ATTR_NAME);
  }
  if (person.nickname !== undefined) {
    const nick: contact.NickName = { nickName: person.nickname ?? '' };
    record.nickName = nick;
    fields.attributes.push(contact.Attribute.ATTR_NICKNAME);
  }
  if (person.note !== undefined) {
    const note: contact.Note = { noteContent: person.note ?? '' };
    record.note = note;
    fields.attributes.push(contact.Attribute.ATTR_NOTE);
  }
  if (person.company !== undefined || person.jobTitle !== undefined) {
    const fallbackOrg: contact.Organization = { name: '' };
    const org: contact.Organization = record.organization ?? fallbackOrg;
    org.name = person.company === undefined ? (org.name ?? '') : (person.company ?? '');
    if (person.jobTitle !== undefined) {
      org.title = person.jobTitle ?? '';
    }
    record.organization = org;
    fields.attributes.push(contact.Attribute.ATTR_ORGANIZATION);
  }
  if (person.image !== undefined) {
    const nextUri = person.image ?? '';
    if (nextUri.length > 0 || optionalText(record.portrait?.uri) !== undefined) {
      const portrait: contact.Portrait = { uri: nextUri };
      record.portrait = portrait;
      fields.attributes.push(contact.Attribute.ATTR_PORTRAIT);
    }
  }
  if (person.addresses) {
    record.postalAddresses = person.addresses.map((a: AddressInput) => {
      const region = a.state ?? a.region;
      const postcode = a.postcode ?? a.postalCode;
      const formatted = a.formatted ??
        [a.street ?? '', a.city ?? '', region ?? '', a.country ?? '', postcode ?? '']
          .filter((v: string) => !!v)
          .join(' ');
      const row: contact.PostalAddress = {
        city: a.city,
        street: a.street,
        region: region,
        postcode: postcode,
        country: a.country,
        neighborhood: a.neighborhood,
        pobox: a.pobox,
        labelName: a.label,
        postalAddress: formatted,
      };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_POSTAL_ADDRESS);
  }
  if (person.imAddresses) {
    record.imAddresses = person.imAddresses.map((item: ImAddressInput) => {
      const row: contact.ImAddress = {
        imAddress: item.username ?? item.imAddress ?? '',
        labelName: item.service ?? item.label,
      };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_IM);
  }
  if (person.urlAddresses) {
    record.websites = person.urlAddresses.map((item: LinkInput) => {
      const row: contact.Website = { website: item.url };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_WEBSITE);
  }
  const relations = person.relations ?? person.relationships;
  if (relations) {
    record.relations = relations.map((item: RelationInput) => {
      const row: contact.Relation = { relationName: item.name, labelName: item.label };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_RELATION);
  }
  const phones = person.phones ?? person.phoneNumbers;
  if (phones) {
    fields.attributes.push(contact.Attribute.ATTR_PHONE);
    record.phoneNumbers = phones.map((phone: PhoneInput) => {
      const number: contact.PhoneNumber = { phoneNumber: phone.number, labelName: phone.label };
      return number;
    });
  }
  if (person.emails) {
    fields.attributes.push(contact.Attribute.ATTR_EMAIL);
    record.emails = person.emails.map((item: EmailInput) => {
      const email: contact.Email = { email: item.address ?? item.email ?? '', labelName: item.label };
      return email;
    });
  }
  return fields;
}

export class ContactsModule extends Module {
  private permissionsInstance: ExpoPermissions | null = null;

  protected moduleName(): string {
    return 'ExpoContacts';
  }

  protected ensureContactsAvailable(): void {
    if (!canIUse('SystemCapability.Applications.ContactsData')) {
      throw new ExpoError('ERR_CONTACTS_UNAVAILABLE', 'Contacts service is not available on this device.');
    }
  }

  protected hasDeclaredPermission(name: string): boolean {
    try {
      const info = bundleManager.getBundleInfoForSelfSync(
        bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_REQUESTED_PERMISSION
      );
      const details = info.reqPermissionDetails;
      if (!details) {
        return false;
      }
      for (let i = 0; i < details.length; i++) {
        if (details[i].name === name) {
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  protected getPermissionsHelper(): ExpoPermissions {
    if (this.permissionsInstance === null) {
      this.permissionsInstance = new ExpoPermissions(this.appContext);
    }
    return this.permissionsInstance;
  }

  protected async getContactsPermissions(): Promise<ExpoPermission> {
    if (
      !this.hasDeclaredPermission('ohos.permission.READ_CONTACTS') ||
      !this.hasDeclaredPermission('ohos.permission.WRITE_CONTACTS')
    ) {
      const denied = new ExpoPermission(false, false);
      denied.accessPrivileges = 'none';
      return denied;
    }
    const helper = this.getPermissionsHelper();
    const read = helper.check('ohos.permission.READ_CONTACTS');
    const result = read.granted ? helper.check('ohos.permission.WRITE_CONTACTS') : read;
    result.accessPrivileges = result.granted ? 'all' : 'none';
    return result;
  }

  protected async requestContactsPermissions(): Promise<ExpoPermission> {
    const candidates: Permissions[] = [];
    if (this.hasDeclaredPermission('ohos.permission.READ_CONTACTS')) {
      candidates.push('ohos.permission.READ_CONTACTS');
    }
    if (this.hasDeclaredPermission('ohos.permission.WRITE_CONTACTS')) {
      candidates.push('ohos.permission.WRITE_CONTACTS');
    }
    if (candidates.length === 0) {
      const denied = new ExpoPermission(false, false);
      denied.accessPrivileges = 'none';
      return denied;
    }
    await this.getPermissionsHelper().request(candidates);
    return this.getContactsPermissions();
  }

  protected async presentSinglePicker(): Promise<Person | null> {
    const options: contact.ContactSelectionOptions = { isMultiSelect: false };
    try {
      const chosen = await contact.selectContacts(options);
      return chosen.length ? new Person(chosen[0]) : null;
    } catch (error) {
      if (isUserCanceled(error as Object)) {
        return null;
      }
      throw new ExpoError('ERR_CONTACT_PICKER', errorMessage(error as Object, 'Failed to present contact picker'));
    }
  }

  protected async presentMultiPicker(): Promise<Person[]> {
    const options: contact.ContactSelectionOptions = { isMultiSelect: true };
    try {
      const rows = await contact.selectContacts(options);
      return rows.map((item: contact.Contact) => new Person(item));
    } catch (error) {
      if (isUserCanceled(error as Object)) {
        return [];
      }
      throw new ExpoError('ERR_CONTACT_PICKER', errorMessage(error as Object, 'Failed to select contacts'));
    }
  }

  protected async presentCreateFormWithInput(input?: PersonInput): Promise<boolean> {
    const entry = createEmptyContact();
    if (input !== undefined) {
      assign(input, entry);
    }
    return await this.openCreateForm(entry);
  }

  protected async presentEditFormById(id: string): Promise<boolean> {
    const entry = await this.lookup(id);
    return await this.openEditForm(entry);
  }

  protected async queryContactsPage(opts: Query, legacyMode: boolean = false): Promise<Page> {
    this.ensureContactsAvailable();
    let all: contact.Contact[];
    try {
      all = await contact.queryContacts(this.appContext.ability);
    } catch (error) {
      throw wrapContactsError(error as Object, 'Failed to query contacts');
    }
    const needle = opts.name ? opts.name.toLowerCase() : '';
    const rows = all
      .filter((entry: contact.Contact) => matchesId(entry, opts.id))
      .map((entry: contact.Contact) => new Person(entry))
      .filter((person: Person) => {
        if (!needle) {
          return true;
        }
        return (
          person.fullName.toLowerCase().includes(needle) ||
          person.givenName.toLowerCase().includes(needle) ||
          person.familyName.toLowerCase().includes(needle)
        );
      });
    const sort = opts.sortOrder ?? opts.sort;
    if (sort === 'givenName' || sort === 'firstName') {
      rows.sort((a: Person, b: Person) => a.givenName.localeCompare(b.givenName));
    } else if (sort === 'familyName' || sort === 'lastName') {
      rows.sort((a: Person, b: Person) => a.familyName.localeCompare(b.familyName));
    }
    const rawOffset = opts.pageOffset !== undefined ? opts.pageOffset : opts.offset;
    const rawSize = opts.pageSize !== undefined ? opts.pageSize : opts.limit;
    const start = Math.max(0, rawOffset ?? 0);
    const clampedSize = rawSize !== undefined ? Math.max(0, rawSize) : undefined;
    const result = new Page();
    result.total = rows.length;
    result.hasPreviousPage = start > 0;
    if (!legacyMode && clampedSize === 0) {
      result.hasNextPage = start < rows.length;
      result.data = [];
      return result;
    }
    const end = start + (clampedSize && clampedSize > 0 ? clampedSize : rows.length);
    result.hasNextPage = end < rows.length;
    result.data = rows.slice(start, end);
    return result;
  }

  protected async addContactRecord(input: PersonInput): Promise<string> {
    this.ensureContactsAvailable();
    const entry = createEmptyContact();
    assign(input, entry);
    let id: number;
    try {
      id = await contact.addContact(this.appContext.ability, entry);
    } catch (error) {
      throw wrapContactsError(error as Object, 'Failed to add contact');
    }
    this.emitChange();
    let resultId = String(id);
    try {
      const rows = await contact.queryContacts(this.appContext.ability);
      const created = rows.find((value: contact.Contact) => String(value.id) === resultId);
      if (created?.key) {
        resultId = created.key;
      }
    } catch {
      // Fall back to numeric id if READ_CONTACTS is unavailable
    }
    return resultId;
  }

  protected async updateContactRecord(updates: PersonInput): Promise<string> {
    this.ensureContactsAvailable();
    const targetId = updates.id ?? '';
    const entry = await this.lookup(targetId);
    const fields = assign(updates, entry);
    if (!fields.attributes.length) {
      if (updates.image !== undefined && optionalText(updates.image) === undefined) {
        return targetId;
      }
      throw new ExpoError('ERR_CONTACT_FIELDS', 'No writable fields supplied');
    }
    try {
      await contact.updateContact(this.appContext.ability, entry, fields);
    } catch (error) {
      throw wrapContactsError(error as Object, 'Failed to update contact');
    }
    this.emitChange();
    return targetId;
  }

  protected async removeContactById(id: string): Promise<boolean> {
    this.ensureContactsAvailable();
    const entry = await this.lookup(id);
    if (!entry.key) {
      throw new ExpoError('ERR_CONTACT_KEY', 'Missing contact key');
    }
    try {
      await contact.deleteContact(this.appContext.ability, entry.key);
    } catch (error) {
      throw wrapContactsError(error as Object, 'Failed to delete contact');
    }
    this.emitChange();
    return true;
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      if (this.moduleName() === 'ExpoContacts') {
        Events('contactsDidChange', 'onContactsChange');
      } else {
        Events('contactsDidChange');
      }
      AsyncFunction('getPermissionsAsync', async () => this.getContactsPermissions());
      AsyncFunction('requestPermissionsAsync', async () => this.requestContactsPermissions());
      AsyncFunction('presentContactPickerAsync', async () => this.presentSinglePicker());
      AsyncFunction('selectContacts', async () => this.presentMultiPicker());
      AsyncFunction('presentCreateFormAsync', async (args: Object[]) => {
        const input = args.length > 0 && args[0] ? (args[0] as PersonInput) : undefined;
        return await this.presentCreateFormWithInput(input);
      });
      AsyncFunction('editWithFormAsync', async (args: Object[]) => {
        return await this.presentEditFormById(args[0] as string);
      });
      AsyncFunction('presentFormAsync', async (args: Object[]) => {
        const contactId = args.length > 0 ? (args[0] as string | null | undefined) : undefined;
        const patchData = args.length > 1 ? fromLegacyInput(args[1] as Object | null | undefined) : undefined;
        if (contactId) {
          const entry = await this.lookup(contactId);
          if (patchData) {
            assign(patchData, entry);
          }
          return await this.openEditForm(entry);
        }
        const entry = createEmptyContact();
        if (patchData) {
          assign(patchData, entry);
        }
        return await this.openCreateForm(entry);
      });
      AsyncFunction('hasContactsAsync', async () => {
        this.ensureContactsAvailable();
        try {
          return (await contact.queryContacts(this.appContext.ability)).length > 0;
        } catch (error) {
          throw wrapContactsError(error as Object, 'Failed to query contacts');
        }
      });
      AsyncFunction('getContactsAsync', async (args: Object[]) => {
        const opts = args.length > 0 && args[0] ? (args[0] as Query) : new Query();
        const page = await this.queryContactsPage(opts, true);
        const projected: Record<string, Object | null> = {};
        projected['data'] = page.data.map((person: Person) => toLegacyPerson(person, opts.fields));
        projected['hasNextPage'] = page.hasNextPage;
        projected['hasPreviousPage'] = page.hasPreviousPage;
        projected['total'] = page.total;
        return projected;
      });
      AsyncFunction('addContactAsync', async (args: Object[]) => {
        return await this.addContactRecord(fromLegacyInput(args[0] as Object));
      });
      AsyncFunction('updateContactAsync', async (args: Object[]) => {
        return await this.updateContactRecord(fromLegacyInput(args[0] as Object));
      });
      AsyncFunction('removeContactAsync', async (args: Object[]) => {
        return await this.removeContactById(args[0] as string);
      });
    });
  }

  protected emitChange(): void {
    this.sendEvent('contactsDidChange', true);
    if (this.name === 'ExpoContacts') {
      this.sendEvent('onContactsChange', true);
    }
  }

  protected async openCreateForm(entry: contact.Contact): Promise<boolean> {
    try {
      const id = await contact.addContactViaUI(this.appContext.ability, entry);
      if (id >= 0) {
        this.emitChange();
        return true;
      }
      return false;
    } catch (error) {
      if (isUserCanceled(error as Object)) {
        return false;
      }
      throw new ExpoError('ERR_CONTACT_FORM', errorMessage(error as Object, 'Failed to present create contact form'));
    }
  }

  protected async openEditForm(entry: contact.Contact): Promise<boolean> {
    try {
      const id = await contact.saveToExistingContactViaUI(this.appContext.ability, entry);
      if (id >= 0) {
        this.emitChange();
        return true;
      }
      return false;
    } catch (error) {
      if (isUserCanceled(error as Object)) {
        return false;
      }
      throw new ExpoError('ERR_CONTACT_FORM', errorMessage(error as Object, 'Failed to present edit contact form'));
    }
  }

  protected async lookup(id: string): Promise<contact.Contact> {
    this.ensureContactsAvailable();
    let rows: contact.Contact[];
    try {
      rows = await contact.queryContacts(this.appContext.ability);
    } catch (error) {
      throw wrapContactsError(error as Object, 'Failed to query contacts');
    }
    const item = rows.find((value: contact.Contact) => value.key === id || String(value.id) === id);
    if (!item) {
      throw new ExpoError('ERR_CONTACT_MISSING', 'Unknown contact');
    }
    return item;
  }
}
