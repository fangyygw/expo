import { contact } from '@kit.ContactsKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

const CONTACT_DATE_PATTERN = new RegExp('^(\\d{4}|-)-(\\d{2})-(\\d{2})$');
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

function optionalText(value?: string): string | undefined {
  return value && value.length > 0 ? value : undefined;
}

class Phone {
  public number: string;
  public label: string;
  constructor(item: contact.PhoneNumber) {
    this.number = item.phoneNumber;
    this.label = item.labelName ?? 'mobile';
  }
}
class Email {
  public address: string;
  public email: string;
  public label: string;
  constructor(item: contact.Email) {
    this.email = item.email;
    this.address = item.email;
    this.label = item.labelName ?? 'other';
  }
}
class Address {
  public street?: string;
  public city?: string;
  public state?: string;
  public postcode?: string;
  public postalCode?: string;
  public region?: string;
  public country?: string;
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
    this.label = item.labelName;
    this.formatted = item.postalAddress;
  }
}
class Link {
  public url: string;
  constructor(url: string) {
    this.url = url;
  }
}
class Relation {
  public name: string;
  public label?: string;
  constructor(row: contact.Relation) {
    this.name = row.relationName;
    this.label = row.labelName;
  }
}
class ContactDate {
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
class DateRow {
  public date: ContactDate;
  public label?: string;
  constructor(event: contact.Event) {
    this.date = new ContactDate(event.eventDate);
    this.label = event.labelName;
  }
}
function eventDate(value: ContactDate, birthday: boolean, label?: string): contact.Event {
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
class Person {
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
  public relations?: Relation[];
  public relationships?: Relation[];
  public urlAddresses?: Link[];
  public emails: Email[];
  public phones: Phone[];
  public phoneNumbers: Phone[];
  public contactType: string = 'person';
  constructor(value: contact.Contact) {
    this.id = value.key || String(value.id);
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
class Page {
  public data: Person[] = [];
  public hasNextPage: boolean = false;
  public hasPreviousPage: boolean = false;
  public total: number = 0;
}
class Query {
  public pageOffset?: number;
  public pageSize?: number;
  public limit?: number;
  public name?: string;
  public id?: Object;
  public sort?: string;
  public sortOrder?: string;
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

function assign(person: Person, record: contact.Contact): contact.ContactAttributes {
  const fields: contact.ContactAttributes = { attributes: [] };
  if (person.dates !== undefined || person.birthday !== undefined) {
    const old = record.events ?? [];
    const dates = person.dates !== undefined
      ? person.dates.map((row: DateRow) => eventDate(row.date, false, row.label))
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
    name.fullName = person.fullName ?? person.name ?? (composed || name.fullName || '');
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
    record.postalAddresses = person.addresses.map((a: Address) => {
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
        labelName: a.label,
        postalAddress: formatted,
      };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_POSTAL_ADDRESS);
  }
  if (person.urlAddresses) {
    record.websites = person.urlAddresses.map((item: Link) => {
      const row: contact.Website = { website: item.url };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_WEBSITE);
  }
  const relations = person.relations ?? person.relationships;
  if (relations) {
    record.relations = relations.map((item: Relation) => {
      const row: contact.Relation = { relationName: item.name, labelName: item.label };
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_RELATION);
  }
  const phones = person.phones ?? person.phoneNumbers;
  if (phones) {
    fields.attributes.push(contact.Attribute.ATTR_PHONE);
    record.phoneNumbers = phones.map((phone: Phone) => {
      const number: contact.PhoneNumber = { phoneNumber: phone.number, labelName: phone.label };
      return number;
    });
  }
  if (person.emails) {
    fields.attributes.push(contact.Attribute.ATTR_EMAIL);
    record.emails = person.emails.map((item: Email) => {
      const email: contact.Email = { email: item.address ?? item.email, labelName: item.label };
      return email;
    });
  }
  return fields;
}

export class ContactsModule extends Module {
  protected moduleName(): string {
    return 'ExpoContacts';
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      if (this.moduleName() === 'ExpoContacts') {
        Events('contactsDidChange', 'onContactsChange');
      } else {
        Events('contactsDidChange');
      }
      const access = new ExpoPermissions(this.appContext);
      AsyncFunction('getPermissionsAsync', async () => {
        const result = access.check('ohos.permission.READ_CONTACTS');
        result.accessPrivileges = result.granted ? 'all' : 'none';
        return result;
      });
      AsyncFunction('requestPermissionsAsync', async () => {
        const result = await access.request([
          'ohos.permission.READ_CONTACTS',
          'ohos.permission.WRITE_CONTACTS',
        ]);
        result.accessPrivileges = result.granted ? 'all' : 'none';
        return result;
      });
      AsyncFunction('presentContactPickerAsync', async () => {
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
      });
      AsyncFunction('selectContacts', async () => {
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
      });
      AsyncFunction('presentCreateFormAsync', async (args: Object[]) => {
        const entry = createEmptyContact();
        if (args.length > 0 && args[0]) {
          assign(args[0] as Person, entry);
        }
        return await this.openCreateForm(entry);
      });
      AsyncFunction('editWithFormAsync', async (args: Object[]) => {
        const targetId = args[0] as string;
        const entry = await this.lookup(targetId);
        return await this.openEditForm(entry);
      });
      AsyncFunction('presentFormAsync', async (args: Object[]) => {
        const contactId = args.length > 0 ? (args[0] as string | null | undefined) : undefined;
        const patchData = args.length > 1 ? (args[1] as Person | null | undefined) : undefined;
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
      AsyncFunction('hasContactsAsync', async () => (await contact.queryContacts(this.appContext.ability)).length > 0);
      AsyncFunction('getContactsAsync', async (args: Object[]) => {
        const opts = args.length > 0 && args[0] ? (args[0] as Query) : new Query();
        const all = await contact.queryContacts(this.appContext.ability);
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
        const start = Math.max(0, opts.pageOffset ?? 0);
        const result = new Page();
        result.total = rows.length;
        result.hasPreviousPage = start > 0;
        if (opts.limit === 0) {
          result.hasNextPage = start < rows.length;
          result.data = [];
          return result;
        }
        const end = start + (opts.pageSize || rows.length);
        result.hasNextPage = end < rows.length;
        result.data = rows.slice(start, end);
        return result;
      });
      AsyncFunction('addContactAsync', async (args: Object[]) => {
        const entry = createEmptyContact();
        assign(args[0] as Person, entry);
        const id = await contact.addContact(this.appContext.ability, entry);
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
      });
      AsyncFunction('updateContactAsync', async (args: Object[]) => {
        const updates = args[0] as Person;
        const entry = await this.lookup(updates.id);
        const fields = assign(updates, entry);
        if (!fields.attributes.length) {
          if (updates.image !== undefined && optionalText(updates.image) === undefined) {
            return updates.id;
          }
          throw new ExpoError('ERR_CONTACT_FIELDS', 'No writable fields supplied');
        }
        await contact.updateContact(this.appContext.ability, entry, fields);
        this.emitChange();
        return updates.id;
      });
      AsyncFunction('removeContactAsync', async (args: Object[]) => {
        const entry = await this.lookup(args[0] as string);
        if (!entry.key) {
          throw new ExpoError('ERR_CONTACT_KEY', 'Missing contact key');
        }
        await contact.deleteContact(this.appContext.ability, entry.key);
        this.emitChange();
        return true;
      });
    });
  }

  private emitChange(): void {
    this.sendEvent('contactsDidChange', true);
    if (this.name === 'ExpoContacts') {
      this.sendEvent('onContactsChange', true);
    }
  }

  private async openCreateForm(entry: contact.Contact): Promise<boolean> {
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

  private async openEditForm(entry: contact.Contact): Promise<boolean> {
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

  private async lookup(id: string): Promise<contact.Contact> {
    const rows = await contact.queryContacts(this.appContext.ability);
    const item = rows.find((value: contact.Contact) => value.key === id || String(value.id) === id);
    if (!item) {
      throw new ExpoError('ERR_CONTACT_MISSING', 'Unknown contact');
    }
    return item;
  }
}
