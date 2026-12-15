import { contact } from '@kit.ContactsKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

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
    this.country = item.country;
    this.label = item.labelName;
    this.formatted = item.postalAddress;
  }
}
class Link {
  public url: string;
  constructor(url: string) { this.url = url; }
}
class Relation {
  public name: string;
  public label?: string;
  constructor(row: contact.Relation) { this.name = row.relationName; this.label = row.labelName; }
}
class ContactDate {
  public year?: number;
  public month: number;
  public day: number;
  constructor(value: string) {
    const parts = /^(\d{4}|-)-(\d{2})-(\d{2})$/.exec(value);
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
  if (!value || !Number.isInteger(value.day) || !Number.isInteger(value.month) ||
    value.month < 1 || value.month > 12 || value.day < 1 ||
    (value.year !== undefined && (!Number.isInteger(value.year) || value.year < 100 || value.year > 9999)) ||
    value.day > new Date(Date.UTC(value.year ?? 2000, value.month, 0)).getUTCDate()) {
    throw new ExpoError('ERR_CONTACT_DATE', 'Invalid contact date');
  }
  const year = value.year === undefined ? '-' : String(value.year).padStart(4, '0');
  const event = new contact.Event();
  event.labelId = birthday ? contact.Event.EVENT_BIRTHDAY : contact.Event.CUSTOM_LABEL;
  if (!birthday) event.labelName = label ?? 'other';
  event.eventDate = year + '-' + String(value.month).padStart(2, '0') + '-' + String(value.day).padStart(2, '0');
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
  public suffix?: string;
  public phoneticGivenName?: string;
  public phoneticFamilyName?: string;
  public phoneticMiddleName?: string;
  public company?: string;
  public jobTitle?: string;
  public note?: string;
  public image?: string;
  public birthday?: ContactDate;
  public dates: DateRow[];
  public addresses?: Address[];
  public relations?: Relation[];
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
    this.middleName = value.name?.middleName;
    this.nickname = value.nickName?.nickName;
    this.prefix = value.name?.namePrefix;
    this.suffix = value.name?.nameSuffix;
    this.phoneticGivenName = value.name?.givenNamePhonetic;
    this.phoneticMiddleName = value.name?.middleNamePhonetic;
    this.phoneticFamilyName = value.name?.familyNamePhonetic;
    this.company = value.organization?.name;
    this.jobTitle = value.organization?.title;
    this.note = value.note?.noteContent;
    this.image = value.portrait?.uri;
    const events = value.events ?? [];
    const birthday = events.find((event: contact.Event) => event.labelId === contact.Event.EVENT_BIRTHDAY);
    if (birthday) this.birthday = new ContactDate(birthday.eventDate);
    this.dates = events.filter((event: contact.Event) => event.labelId !== contact.Event.EVENT_BIRTHDAY)
      .map((event: contact.Event) => new DateRow(event));
    this.addresses = (value.postalAddresses ?? []).map((row: contact.PostalAddress) => new Address(row));
    this.relations = (value.relations ?? []).map((row: contact.Relation) => new Relation(row));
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
interface Query {
  pageOffset?: number;
  pageSize?: number;
  name?: string;
  id?: string;
}
function assign(person: Person, record: contact.Contact): contact.ContactAttributes {
  const fields = new contact.ContactAttributes();
  fields.attributes = [];
  if (person.dates !== undefined || person.birthday !== undefined) {
    const old = record.events ?? [];
    const dates = person.dates !== undefined ? person.dates.map((row: DateRow) => eventDate(row.date, false, row.label))
      : old.filter((event: contact.Event) => event.labelId !== contact.Event.EVENT_BIRTHDAY);
    const birthdays = person.birthday === undefined ?
      old.filter((event: contact.Event) => event.labelId === contact.Event.EVENT_BIRTHDAY) :
      (person.birthday ? [eventDate(person.birthday, true)] : []);
    record.events = dates.concat(birthdays);
    fields.attributes.push(contact.Attribute.ATTR_CONTACT_EVENT);
  }
  if (person.givenName !== undefined || person.firstName !== undefined || person.familyName !== undefined ||
      person.lastName !== undefined || person.middleName !== undefined || person.name !== undefined ||
      person.fullName !== undefined || person.prefix !== undefined || person.suffix !== undefined ||
      person.phoneticGivenName !== undefined || person.phoneticFamilyName !== undefined || person.phoneticMiddleName !== undefined) {
    const name = record.name ?? new contact.Name();
    if (person.givenName !== undefined || person.firstName !== undefined) name.givenName = person.givenName ?? person.firstName ?? '';
    if (person.familyName !== undefined || person.lastName !== undefined) name.familyName = person.familyName ?? person.lastName ?? '';
    if (person.middleName !== undefined) name.middleName = person.middleName ?? '';
    if (person.prefix !== undefined) name.namePrefix = person.prefix ?? '';
    if (person.suffix !== undefined) name.nameSuffix = person.suffix ?? '';
    if (person.phoneticGivenName !== undefined) name.givenNamePhonetic = person.phoneticGivenName ?? '';
    if (person.phoneticMiddleName !== undefined) name.middleNamePhonetic = person.phoneticMiddleName ?? '';
    if (person.phoneticFamilyName !== undefined) name.familyNamePhonetic = person.phoneticFamilyName ?? '';
    const composed = [name.givenName ?? '', name.middleName ?? '', name.familyName ?? ''].filter((v: string) => !!v).join(' ');
    name.fullName = person.fullName ?? person.name ?? (composed || name.fullName || '');
    record.name = name;
    fields.attributes.push(contact.Attribute.ATTR_NAME);
  }
  if (person.nickname !== undefined) {
    const nick = new contact.NickName();
    nick.nickName = person.nickname ?? '';
    record.nickName = nick;
    fields.attributes.push(contact.Attribute.ATTR_NICKNAME);
  }
  if (person.note !== undefined) {
    const note = new contact.Note();
    note.noteContent = person.note ?? '';
    record.note = note;
    fields.attributes.push(contact.Attribute.ATTR_NOTE);
  }
  if (person.company !== undefined || person.jobTitle !== undefined) {
    const org = record.organization ?? new contact.Organization();
    org.name = person.company === undefined ? (org.name ?? '') : (person.company ?? '');
    if (person.jobTitle !== undefined) org.title = person.jobTitle ?? '';
    record.organization = org;
    fields.attributes.push(contact.Attribute.ATTR_ORGANIZATION);
  }
  if (person.image !== undefined) {
    const portrait = new contact.Portrait();
    portrait.uri = person.image ?? '';
    record.portrait = portrait;
    fields.attributes.push(contact.Attribute.ATTR_PORTRAIT);
  }
  if (person.addresses) {
    record.postalAddresses = person.addresses.map((a: Address) => {
      const row = new contact.PostalAddress();
      row.city = a.city;
      row.street = a.street;
      row.region = a.state ?? a.region;
      row.postcode = a.postcode;
      row.country = a.country;
      row.labelName = a.label;
      row.postalAddress = a.formatted ?? [a.street ?? '', a.city ?? '', row.region ?? '', a.country ?? '', a.postcode ?? ''].filter((v: string) => !!v).join(' ');
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_POSTAL_ADDRESS);
  }
  if (person.urlAddresses) {
    record.websites = person.urlAddresses.map((item: Link) => {
      const row = new contact.Website();
      row.website = item.url;
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_WEBSITE);
  }
  if (person.relations) {
    record.relations = person.relations.map((item: Relation) => {
      const row = new contact.Relation();
      row.relationName = item.name;
      row.labelName = item.label;
      return row;
    });
    fields.attributes.push(contact.Attribute.ATTR_RELATION);
  }
  const phones = person.phones ?? person.phoneNumbers;
  if (phones) {
    fields.attributes.push(contact.Attribute.ATTR_PHONE);
    record.phoneNumbers = phones.map((phone: Phone) => {
      const number = new contact.PhoneNumber();
      number.phoneNumber = phone.number;
      number.labelName = phone.label;
      return number;
    });
  }
  if (person.emails) {
    fields.attributes.push(contact.Attribute.ATTR_EMAIL);
    record.emails = person.emails.map((item: Email) => {
      const email = new contact.Email();
      email.email = item.address ?? item.email;
      email.labelName = item.label;
      return email;
    });
  }
  return fields;
}

export class ContactsModule extends ExpoModule {
  public name: string = 'ExpoContacts';
  constructor(context: ExpoModuleContext) {
    super(context);
    const access = new ExpoPermissions(context);
    this.methods.set('getPermissionsAsync', async () => access.check('ohos.permission.READ_CONTACTS'));
    this.methods.set('requestPermissionsAsync', () => access.request(['ohos.permission.READ_CONTACTS','ohos.permission.WRITE_CONTACTS']));
    this.methods.set('presentContactPickerAsync', async () => {
      const chosen = await contact.selectContacts({isMultiSelect:false});
      return chosen.length ? new Person(chosen[0]) : null;
    });
    this.methods.set('selectContacts', async () => {
      const rows = await contact.selectContacts({isMultiSelect:true});
      return rows.map((item: contact.Contact) => new Person(item));
    });
    this.methods.set('hasContactsAsync', async () => (await contact.queryContacts(context.ability)).length > 0);
    this.methods.set('getContactsAsync', async (args: Object[]) => {
      const opts = args[0] as Query;
      const all = await contact.queryContacts(context.ability);
      const rows = all.filter((entry: contact.Contact) => !opts?.id || entry.key === opts.id || String(entry.id) === opts.id)
        .map((entry: contact.Contact) => new Person(entry)).filter((person: Person) => {
        return (!opts?.name || person.fullName.includes(opts.name));
      });
      const start = Math.max(0, opts?.pageOffset ?? 0);
      const end = start + (opts?.pageSize || rows.length);
      const result = new Page();
      result.total = rows.length;
      result.hasPreviousPage = start > 0;
      result.hasNextPage = end < rows.length;
      result.data = rows.slice(start,end);
      return result;
    });
    this.methods.set('addContactAsync', async (args: Object[]) => {
      const entry = new contact.Contact();
      assign(args[0] as Person,entry);
      const id = await contact.addContact(context.ability,entry);
      this.sendEvent('contactsDidChange',true);
      return String(id);
    });
    this.methods.set('updateContactAsync', async (args: Object[]) => {
      const updates = args[0] as Person;
      const entry = await this.lookup(updates.id);
      const fields = assign(updates,entry);
      if (!fields.attributes.length) throw new ExpoError('ERR_CONTACT_FIELDS','No writable fields supplied');
      await contact.updateContact(context.ability,entry,fields);
      this.sendEvent('contactsDidChange',true);
      return updates.id;
    });
    this.methods.set('removeContactAsync', async (args: Object[]) => {
      const entry = await this.lookup(args[0] as string);
      if (!entry.key) throw new ExpoError('ERR_CONTACT_KEY','Missing contact key');
      await contact.deleteContact(context.ability,entry.key);
      this.sendEvent('contactsDidChange',true);
      return true;
    });
  }
  private async lookup(id: string): Promise<contact.Contact> {
    const rows = await contact.queryContacts(this.context.ability);
    const item = rows.find((value: contact.Contact) => value.key === id || String(value.id) === id);
    if (!item) throw new ExpoError('ERR_CONTACT_MISSING','Unknown contact');
    return item;
  }
}
