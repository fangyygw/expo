import {
  AsyncFunction,
  Class,
  Constructor,
  Events,
  ExpoError,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  SharedObject,
  StaticAsyncFunction,
} from '@expo-rnoh/expo-modules-core';
import {
  Address,
  AddressInput,
  ContactDate,
  ContactDateInput,
  ContactsModule,
  DateRow,
  DateRowInput,
  Email,
  EmailInput,
  Link,
  LinkInput,
  Person,
  PersonInput,
  Phone,
  PhoneInput,
  Query,
  Relation,
  RelationInput,
} from './ContactsModule';

interface IdentifiedItem {
  id: string;
}

interface IdentifiedPhone extends IdentifiedItem {
  number: string;
  label: string;
}

interface IdentifiedEmail extends IdentifiedItem {
  address: string;
  email: string;
  label: string;
}

interface IdentifiedAddress extends IdentifiedItem {
  street?: string;
  city?: string;
  state?: string;
  postcode?: string;
  postalCode?: string;
  region?: string;
  country?: string;
  label?: string;
  formatted?: string;
}

interface IdentifiedRelation extends IdentifiedItem {
  name: string;
  label?: string;
}

interface IdentifiedLink extends IdentifiedItem {
  url: string;
}

interface IdentifiedDate extends IdentifiedItem {
  date: ContactDate;
  label?: string;
}

export interface IdentifiedPerson {
  id: string;
  fullName: string;
  givenName: string | null;
  familyName: string | null;
  middleName: string | null;
  phoneticGivenName: string | null;
  phoneticFamilyName: string | null;
  phoneticMiddleName: string | null;
  nickname: string | null;
  prefix: string | null;
  suffix: string | null;
  company: string | null;
  jobTitle: string | null;
  note: string | null;
  image: string | null;
  thumbnail: string | null;
  birthday: ContactDate | null;
  emails: IdentifiedEmail[];
  phones: IdentifiedPhone[];
  addresses: IdentifiedAddress[];
  relations: IdentifiedRelation[];
  urlAddresses: IdentifiedLink[];
  dates: IdentifiedDate[];
}

function textOrNull(value?: string | null): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function hashRowKey(text: string): string {
  let a: number = 0x811c9dc5;
  let b: number = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619);
    b = Math.imul(b ^ code, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
}

function nextOrdinalId(seen: Map<string, number>, rawKey: string): string {
  const key = hashRowKey(rawKey);
  const index = seen.get(key) ?? 0;
  seen.set(key, index + 1);
  return key + '-' + String(index);
}

function identifyPerson(person: Person): IdentifiedPerson {
  const image = textOrNull(person.image);
  const emails: IdentifiedEmail[] = [];
  const emailSeen = new Map<string, number>();
  const rawEmails = person.emails ?? [];
  for (let i = 0; i < rawEmails.length; i++) {
    const item: Email = rawEmails[i];
    const sig = JSON.stringify([person.id, 'emails', item.address ?? '', item.email ?? '', item.label ?? '']);
    emails.push({
      id: nextOrdinalId(emailSeen, sig),
      address: item.address,
      email: item.email,
      label: item.label,
    });
  }

  const phones: IdentifiedPhone[] = [];
  const phoneSeen = new Map<string, number>();
  const rawPhones = person.phones ?? [];
  for (let i = 0; i < rawPhones.length; i++) {
    const item: Phone = rawPhones[i];
    const sig = JSON.stringify([person.id, 'phones', item.label ?? '', item.number ?? '']);
    phones.push({
      id: nextOrdinalId(phoneSeen, sig),
      number: item.number,
      label: item.label,
    });
  }

  const addresses: IdentifiedAddress[] = [];
  const addrSeen = new Map<string, number>();
  const rawAddresses = person.addresses ?? [];
  for (let i = 0; i < rawAddresses.length; i++) {
    const item: Address = rawAddresses[i];
    const sig = JSON.stringify([
      person.id,
      'addresses',
      item.city ?? '',
      item.country ?? '',
      item.formatted ?? '',
      item.label ?? '',
      item.postalCode ?? '',
      item.postcode ?? '',
      item.region ?? '',
      item.state ?? '',
      item.street ?? '',
    ]);
    addresses.push({
      id: nextOrdinalId(addrSeen, sig),
      street: item.street,
      city: item.city,
      state: item.state,
      postcode: item.postcode,
      postalCode: item.postalCode,
      region: item.region,
      country: item.country,
      label: item.label,
      formatted: item.formatted,
    });
  }

  const relations: IdentifiedRelation[] = [];
  const relSeen = new Map<string, number>();
  const rawRelations = person.relations ?? [];
  for (let i = 0; i < rawRelations.length; i++) {
    const item: Relation = rawRelations[i];
    const sig = JSON.stringify([person.id, 'relations', item.label ?? '', item.name ?? '']);
    relations.push({
      id: nextOrdinalId(relSeen, sig),
      name: item.name,
      label: item.label,
    });
  }

  const urlAddresses: IdentifiedLink[] = [];
  const urlSeen = new Map<string, number>();
  const rawUrls = person.urlAddresses ?? [];
  for (let i = 0; i < rawUrls.length; i++) {
    const item: Link = rawUrls[i];
    const sig = JSON.stringify([person.id, 'urlAddresses', item.url ?? '']);
    urlAddresses.push({
      id: nextOrdinalId(urlSeen, sig),
      url: item.url,
    });
  }

  const dates: IdentifiedDate[] = [];
  const dateSeen = new Map<string, number>();
  const rawDates = person.dates ?? [];
  for (let i = 0; i < rawDates.length; i++) {
    const item: DateRow = rawDates[i];
    const sig = JSON.stringify([
      person.id,
      'dates',
      item.label ?? '',
      item.date?.year ?? -1,
      item.date?.month ?? 0,
      item.date?.day ?? 0,
    ]);
    dates.push({
      id: nextOrdinalId(dateSeen, sig),
      date: item.date,
      label: item.label,
    });
  }

  const out: IdentifiedPerson = {
    id: person.id,
    fullName: person.fullName ?? '',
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
    image: image,
    thumbnail: textOrNull(person.thumbnail) ?? image,
    birthday: person.birthday ?? null,
    emails: emails,
    phones: phones,
    addresses: addresses,
    relations: relations,
    urlAddresses: urlAddresses,
    dates: dates,
  };
  return out;
}

function selectPersonFields(person: IdentifiedPerson, fields: string[]): Record<string, Object | null> {
  const out: Record<string, Object | null> = {};
  out['id'] = person.id;
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (field === 'fullName') {
      out['fullName'] = person.fullName;
    } else if (field === 'givenName') {
      out['givenName'] = person.givenName;
    } else if (field === 'familyName') {
      out['familyName'] = person.familyName;
    } else if (field === 'middleName') {
      out['middleName'] = person.middleName;
    } else if (field === 'phoneticGivenName') {
      out['phoneticGivenName'] = person.phoneticGivenName;
    } else if (field === 'phoneticFamilyName') {
      out['phoneticFamilyName'] = person.phoneticFamilyName;
    } else if (field === 'phoneticMiddleName') {
      out['phoneticMiddleName'] = person.phoneticMiddleName;
    } else if (field === 'nickname') {
      out['nickname'] = person.nickname;
    } else if (field === 'prefix') {
      out['prefix'] = person.prefix;
    } else if (field === 'suffix') {
      out['suffix'] = person.suffix;
    } else if (field === 'company') {
      out['company'] = person.company;
    } else if (field === 'jobTitle') {
      out['jobTitle'] = person.jobTitle;
    } else if (field === 'note') {
      out['note'] = person.note;
    } else if (field === 'image') {
      out['image'] = person.image;
    } else if (field === 'thumbnail') {
      out['thumbnail'] = person.thumbnail;
    } else if (field === 'birthday') {
      out['birthday'] = person.birthday;
    } else if (field === 'emails') {
      out['emails'] = person.emails;
    } else if (field === 'phones') {
      out['phones'] = person.phones;
    } else if (field === 'addresses') {
      out['addresses'] = person.addresses;
    } else if (field === 'relations') {
      out['relations'] = person.relations;
    } else if (field === 'urlAddresses') {
      out['urlAddresses'] = person.urlAddresses;
    } else if (field === 'dates') {
      out['dates'] = person.dates;
    }
  }
  return out;
}

function buildResetPatch(id: string, input: PersonInput): PersonInput {
  const out: PersonInput = {
    id: id,
    givenName: input.givenName !== undefined ? input.givenName : null,
    familyName: input.familyName !== undefined ? input.familyName : null,
    middleName: input.middleName !== undefined ? input.middleName : null,
    nickname: input.nickname !== undefined ? input.nickname : null,
    prefix: input.prefix !== undefined ? input.prefix : null,
    suffix: input.suffix !== undefined ? input.suffix : null,
    phoneticGivenName: input.phoneticGivenName !== undefined ? input.phoneticGivenName : null,
    phoneticFamilyName: input.phoneticFamilyName !== undefined ? input.phoneticFamilyName : null,
    phoneticMiddleName: input.phoneticMiddleName !== undefined ? input.phoneticMiddleName : null,
    company: input.company !== undefined ? input.company : null,
    jobTitle: input.jobTitle !== undefined ? input.jobTitle : null,
    note: input.note !== undefined ? input.note : null,
    image: input.image !== undefined ? input.image : null,
    birthday: input.birthday !== undefined ? input.birthday : null,
    dates: input.dates !== undefined ? input.dates : [],
    addresses: input.addresses !== undefined ? input.addresses : [],
    relations: input.relations !== undefined ? input.relations : [],
    urlAddresses: input.urlAddresses !== undefined ? input.urlAddresses : [],
    emails: input.emails !== undefined ? input.emails : [],
    phones: input.phones !== undefined ? input.phones : [],
  };
  return out;
}

function copyPatchWithId(id: string, input: PersonInput): PersonInput {
  const out: PersonInput = { id: id };
  if (input.givenName !== undefined) {
    out.givenName = input.givenName;
  }
  if (input.familyName !== undefined) {
    out.familyName = input.familyName;
  }
  if (input.fullName !== undefined) {
    out.fullName = input.fullName;
  }
  if (input.firstName !== undefined) {
    out.firstName = input.firstName;
  }
  if (input.lastName !== undefined) {
    out.lastName = input.lastName;
  }
  if (input.name !== undefined) {
    out.name = input.name;
  }
  if (input.middleName !== undefined) {
    out.middleName = input.middleName;
  }
  if (input.nickname !== undefined) {
    out.nickname = input.nickname;
  }
  if (input.prefix !== undefined) {
    out.prefix = input.prefix;
  }
  if (input.namePrefix !== undefined) {
    out.namePrefix = input.namePrefix;
  }
  if (input.suffix !== undefined) {
    out.suffix = input.suffix;
  }
  if (input.nameSuffix !== undefined) {
    out.nameSuffix = input.nameSuffix;
  }
  if (input.phoneticGivenName !== undefined) {
    out.phoneticGivenName = input.phoneticGivenName;
  }
  if (input.phoneticFirstName !== undefined) {
    out.phoneticFirstName = input.phoneticFirstName;
  }
  if (input.phoneticFamilyName !== undefined) {
    out.phoneticFamilyName = input.phoneticFamilyName;
  }
  if (input.phoneticLastName !== undefined) {
    out.phoneticLastName = input.phoneticLastName;
  }
  if (input.phoneticMiddleName !== undefined) {
    out.phoneticMiddleName = input.phoneticMiddleName;
  }
  if (input.company !== undefined) {
    out.company = input.company;
  }
  if (input.jobTitle !== undefined) {
    out.jobTitle = input.jobTitle;
  }
  if (input.note !== undefined) {
    out.note = input.note;
  }
  if (input.image !== undefined) {
    out.image = input.image;
  }
  if (input.birthday !== undefined) {
    out.birthday = input.birthday;
  }
  if (input.dates !== undefined) {
    out.dates = input.dates;
  }
  if (input.addresses !== undefined) {
    out.addresses = input.addresses;
  }
  if (input.relations !== undefined) {
    out.relations = input.relations;
  }
  if (input.relationships !== undefined) {
    out.relationships = input.relationships;
  }
  if (input.urlAddresses !== undefined) {
    out.urlAddresses = input.urlAddresses;
  }
  if (input.emails !== undefined) {
    out.emails = input.emails;
  }
  if (input.phones !== undefined) {
    out.phones = input.phones;
  }
  if (input.phoneNumbers !== undefined) {
    out.phoneNumbers = input.phoneNumbers;
  }
  return out;
}

function extractItemId(raw: Object): string {
  if (typeof raw === 'string') {
    return raw as string;
  }
  return (raw as IdentifiedItem).id ?? '';
}

function findNewId(before: IdentifiedItem[], after: IdentifiedItem[]): string {
  for (let i = 0; i < after.length; i++) {
    const candidate = after[i].id;
    let existed = false;
    for (let j = 0; j < before.length; j++) {
      if (before[j].id === candidate) {
        existed = true;
        break;
      }
    }
    if (!existed) {
      return candidate;
    }
  }
  throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail was not saved');
}

function buildQuery(raw?: Object): Query {
  const q = new Query();
  if (raw === undefined || raw === null) {
    return q;
  }
  const src = raw as Query;
  q.id = src.id;
  q.name = src.name;
  q.sort = src.sort;
  q.sortOrder = src.sortOrder;
  q.limit = src.limit;
  q.offset = src.offset;
  q.pageSize = src.pageSize !== undefined ? src.pageSize : src.limit;
  q.pageOffset = src.pageOffset !== undefined ? src.pageOffset : src.offset;
  return q;
}

export class ExpoContactObject extends SharedObject {
  public readonly id: string;
  public snapshot: Person | null = null;

  constructor(id: string) {
    super();
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a contact ID');
    }
    this.__expo_module_name__ = 'ExpoContactsNext';
    this.__expo_class_name__ = 'Contact';
    this.id = id;
  }

  public static fromRecord(record: Person): ExpoContactObject {
    const item = new ExpoContactObject(record.id);
    item.snapshot = record;
    return item;
  }
}

export class ContactsNextModule extends ContactsModule {
  protected override moduleName(): string {
    return 'ExpoContactsNext';
  }

  private async loadDetails(self: ExpoContactObject): Promise<IdentifiedPerson> {
    if (self.snapshot !== null) {
      return identifyPerson(self.snapshot);
    }
    const q = new Query();
    q.id = self.id;
    const page = await this.queryContactsPage(q);
    if (page.data.length === 0) {
      throw new ExpoError('ERR_CONTACT_MISSING', 'Contact not found');
    }
    return identifyPerson(page.data[0]);
  }

  private async patchSelf(self: ExpoContactObject, input: PersonInput): Promise<void> {
    await this.updateContactRecord(copyPatchWithId(self.id, input));
    self.snapshot = null;
  }

  private async loadAllDetails(fields: string[], rawOptions?: Object): Promise<Object[]> {
    const q = buildQuery(rawOptions);
    if (q.limit === 0 || q.pageSize === 0) {
      return [] as Object[];
    }
    const page = await this.queryContactsPage(q);
    const results: Object[] = [];
    for (let i = 0; i < page.data.length; i++) {
      const identified = identifyPerson(page.data[i]);
      if (fields.length > 0) {
        results.push(selectPersonFields(identified, fields));
      } else {
        results.push(identified);
      }
    }
    return results;
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      Events('contactsDidChange');

      AsyncFunction('getPermissionsAsync', async () => this.getContactsPermissions());
      AsyncFunction('requestPermissionsAsync', async () => this.requestContactsPermissions());

      Class('Contact', () => {
        Constructor((args: Object[]): Object => {
          return new ExpoContactObject(args[0] as string);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoContactObject).id);

        StaticAsyncFunction('getAll', async (args: Object[]) => {
          const q = buildQuery(args.length > 0 ? args[0] : undefined);
          if (q.limit === 0 || q.pageSize === 0) {
            return [] as ExpoContactObject[];
          }
          const page = await this.queryContactsPage(q);
          return page.data.map((row: Person) => ExpoContactObject.fromRecord(row));
        });

        StaticAsyncFunction('getAllDetails', async (args: Object[]) => {
          const fields = args.length > 0 && Array.isArray(args[0]) ? args[0] as string[] : [];
          const options = args.length > 1 ? args[1] : undefined;
          return this.loadAllDetails(fields, options);
        });

        StaticAsyncFunction('getCount', async () => {
          const q = new Query();
          q.pageSize = 1;
          return (await this.queryContactsPage(q)).total;
        });

        const hasAny = async (): Promise<boolean> => {
          const q = new Query();
          q.pageSize = 1;
          return (await this.queryContactsPage(q)).total > 0;
        };
        StaticAsyncFunction('hasAny', hasAny);
        StaticAsyncFunction('hasAnyContacts', hasAny);

        StaticAsyncFunction('create', async (args: Object[]) => {
          const id = await this.addContactRecord(args[0] as PersonInput);
          return new ExpoContactObject(id);
        });

        StaticAsyncFunction('presentCreateForm', async (args: Object[]) => {
          const input = args.length > 0 && args[0] ? (args[0] as PersonInput) : undefined;
          return await this.presentCreateFormWithInput(input);
        });

        StaticAsyncFunction('presentPicker', async () => {
          const selected = await this.presentSinglePicker();
          return selected !== null ? ExpoContactObject.fromRecord(selected) : null;
        });

        StaticAsyncFunction('presentAccessPicker', async () => {
          const rows = await this.presentMultiPicker();
          return rows.map((row: Person) => ExpoContactObject.fromRecord(row));
        });

        AsyncFunction('editWithForm', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const saved = await this.presentEditFormById(self.id);
          if (saved) {
            self.snapshot = null;
          }
          return saved;
        });

        AsyncFunction('getDetails', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const fields = args.length > 1 && Array.isArray(args[1]) ? args[1] as string[] : [];
          const details = await this.loadDetails(self);
          return fields.length > 0 ? selectPersonFields(details, fields) : details;
        });

        AsyncFunction('getFullName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).fullName);

        AsyncFunction('getGivenName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).givenName);
        AsyncFunction('setGivenName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { givenName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getFamilyName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).familyName);
        AsyncFunction('setFamilyName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { familyName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getMiddleName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).middleName);
        AsyncFunction('setMiddleName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { middleName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getPhoneticGivenName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).phoneticGivenName);
        AsyncFunction('setPhoneticGivenName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { phoneticGivenName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getPhoneticFamilyName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).phoneticFamilyName);
        AsyncFunction('setPhoneticFamilyName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { phoneticFamilyName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getPhoneticMiddleName', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).phoneticMiddleName);
        AsyncFunction('setPhoneticMiddleName', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { phoneticMiddleName: args[1] as string | null });
          return true;
        });
        AsyncFunction('getNickname', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).nickname);
        AsyncFunction('setNickname', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { nickname: args[1] as string | null });
          return true;
        });
        AsyncFunction('getPrefix', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).prefix);
        AsyncFunction('setPrefix', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { prefix: args[1] as string | null });
          return true;
        });
        AsyncFunction('getSuffix', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).suffix);
        AsyncFunction('setSuffix', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { suffix: args[1] as string | null });
          return true;
        });
        AsyncFunction('getCompany', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).company);
        AsyncFunction('setCompany', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { company: args[1] as string | null });
          return true;
        });
        AsyncFunction('getJobTitle', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).jobTitle);
        AsyncFunction('setJobTitle', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { jobTitle: args[1] as string | null });
          return true;
        });
        AsyncFunction('getNote', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).note);
        AsyncFunction('setNote', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { note: args[1] as string | null });
          return true;
        });
        AsyncFunction('getImage', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).image);
        AsyncFunction('setImage', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { image: args[1] as string | null });
          return true;
        });
        AsyncFunction('getThumbnail', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).thumbnail);
        AsyncFunction('getBirthday', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).birthday);
        AsyncFunction('setBirthday', async (args: Object[]) => {
          await this.patchSelf(args[0] as ExpoContactObject, { birthday: args[1] as ContactDateInput | null });
          return true;
        });

        // Emails
        AsyncFunction('getEmails', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).emails);
        AsyncFunction('addEmail', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as EmailInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).emails;
          const next: EmailInput[] = before.slice();
          next.push(item);
          await this.patchSelf(self, { emails: next });
          const after = (await this.loadDetails(self)).emails;
          return findNewId(before, after);
        });
        AsyncFunction('updateEmail', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as EmailInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).emails;
          const index = before.findIndex((row: IdentifiedEmail) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const updated: EmailInput = {
            id: prev.id,
            address: item.address !== undefined ? item.address : (item.email !== undefined ? item.email : prev.address),
            email: item.email !== undefined ? item.email : (item.address !== undefined ? item.address : prev.email),
            label: item.label !== undefined ? item.label : prev.label,
          };
          const next: EmailInput[] = before.slice();
          next[index] = updated;
          await this.patchSelf(self, { emails: next });
          return null;
        });
        AsyncFunction('deleteEmail', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).emails;
          const index = before.findIndex((row: IdentifiedEmail) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: EmailInput[] = before.slice();
          next.splice(index, 1);
          await this.patchSelf(self, { emails: next });
          return null;
        });

        // Phones
        AsyncFunction('getPhones', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).phones);
        AsyncFunction('addPhone', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as PhoneInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).phones;
          const next: PhoneInput[] = before.slice();
          next.push(item);
          await this.patchSelf(self, { phones: next });
          const after = (await this.loadDetails(self)).phones;
          return findNewId(before, after);
        });
        AsyncFunction('updatePhone', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as PhoneInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).phones;
          const index = before.findIndex((row: IdentifiedPhone) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const updated: PhoneInput = {
            id: prev.id,
            number: item.number !== undefined ? item.number : prev.number,
            label: item.label !== undefined ? item.label : prev.label,
          };
          const next: PhoneInput[] = before.slice();
          next[index] = updated;
          await this.patchSelf(self, { phones: next });
          return null;
        });
        AsyncFunction('deletePhone', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).phones;
          const index = before.findIndex((row: IdentifiedPhone) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: PhoneInput[] = before.slice();
          next.splice(index, 1);
          await this.patchSelf(self, { phones: next });
          return null;
        });

        // Addresses
        AsyncFunction('getAddresses', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).addresses);
        AsyncFunction('addAddress', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as AddressInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).addresses;
          const next: AddressInput[] = before.slice();
          next.push(item);
          await this.patchSelf(self, { addresses: next });
          const after = (await this.loadDetails(self)).addresses;
          return findNewId(before, after);
        });
        AsyncFunction('updateAddress', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as AddressInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).addresses;
          const index = before.findIndex((row: IdentifiedAddress) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const updated: AddressInput = {
            id: prev.id,
            street: item.street !== undefined ? item.street : prev.street,
            city: item.city !== undefined ? item.city : prev.city,
            state: item.state !== undefined ? item.state : prev.state,
            postcode: item.postcode !== undefined ? item.postcode : prev.postcode,
            postalCode: item.postalCode !== undefined ? item.postalCode : prev.postalCode,
            region: item.region !== undefined ? item.region : prev.region,
            country: item.country !== undefined ? item.country : prev.country,
            label: item.label !== undefined ? item.label : prev.label,
            formatted: item.formatted !== undefined ? item.formatted : prev.formatted,
          };
          const next: AddressInput[] = before.slice();
          next[index] = updated;
          await this.patchSelf(self, { addresses: next });
          return null;
        });
        AsyncFunction('deleteAddress', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).addresses;
          const index = before.findIndex((row: IdentifiedAddress) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: AddressInput[] = before.slice();
          next.splice(index, 1);
          await this.patchSelf(self, { addresses: next });
          return null;
        });

        // Relations
        AsyncFunction('getRelations', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).relations);
        AsyncFunction('addRelation', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as RelationInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).relations;
          const next: RelationInput[] = before.slice();
          next.push(item);
          await this.patchSelf(self, { relations: next });
          const after = (await this.loadDetails(self)).relations;
          return findNewId(before, after);
        });
        AsyncFunction('updateRelation', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as RelationInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).relations;
          const index = before.findIndex((row: IdentifiedRelation) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const updated: RelationInput = {
            id: prev.id,
            name: item.name !== undefined ? item.name : prev.name,
            label: item.label !== undefined ? item.label : prev.label,
          };
          const next: RelationInput[] = before.slice();
          next[index] = updated;
          await this.patchSelf(self, { relations: next });
          return null;
        });
        AsyncFunction('deleteRelation', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).relations;
          const index = before.findIndex((row: IdentifiedRelation) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: RelationInput[] = before.slice();
          next.splice(index, 1);
          await this.patchSelf(self, { relations: next });
          return null;
        });

        // UrlAddresses
        AsyncFunction('getUrlAddresses', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).urlAddresses);
        AsyncFunction('addUrlAddress', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as LinkInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).urlAddresses;
          const next: LinkInput[] = before.slice();
          next.push(item);
          await this.patchSelf(self, { urlAddresses: next });
          const after = (await this.loadDetails(self)).urlAddresses;
          return findNewId(before, after);
        });
        AsyncFunction('updateUrlAddress', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as LinkInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).urlAddresses;
          const index = before.findIndex((row: IdentifiedLink) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const updated: LinkInput = {
            id: prev.id,
            url: item.url !== undefined ? item.url : prev.url,
          };
          const next: LinkInput[] = before.slice();
          next[index] = updated;
          await this.patchSelf(self, { urlAddresses: next });
          return null;
        });
        AsyncFunction('deleteUrlAddress', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).urlAddresses;
          const index = before.findIndex((row: IdentifiedLink) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: LinkInput[] = before.slice();
          next.splice(index, 1);
          await this.patchSelf(self, { urlAddresses: next });
          return null;
        });

        // Dates
        AsyncFunction('getDates', async (args: Object[]) => (await this.loadDetails(args[0] as ExpoContactObject)).dates);
        AsyncFunction('addDate', async (args: Object[]) => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as DateRowInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).dates;
          const next: DateRowInput[] = [];
          for (let i = 0; i < before.length; i++) {
            const row = before[i];
            next.push({ id: row.id, date: { year: row.date.year, month: row.date.month, day: row.date.day }, label: row.label });
          }
          next.push(item);
          await this.patchSelf(self, { dates: next });
          const after = (await this.loadDetails(self)).dates;
          return findNewId(before, after);
        });
        AsyncFunction('updateDate', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const item = args[1] as DateRowInput;
          self.snapshot = null;
          const before = (await this.loadDetails(self)).dates;
          const index = before.findIndex((row: IdentifiedDate) => row.id === item.id);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const prev = before[index];
          const srcDate = item.date !== undefined ? item.date : prev.date;
          const copiedDate: ContactDateInput = {
            year: srcDate.year,
            month: srcDate.month,
            day: srcDate.day,
          };
          const updated: DateRowInput = {
            id: prev.id,
            date: copiedDate,
            label: item.label !== undefined ? item.label : prev.label,
          };
          const next: DateRowInput[] = [];
          for (let i = 0; i < before.length; i++) {
            const row = before[i];
            next.push(i === index ? updated : { id: row.id, date: { year: row.date.year, month: row.date.month, day: row.date.day }, label: row.label });
          }
          await this.patchSelf(self, { dates: next });
          return null;
        });
        AsyncFunction('deleteDate', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const targetId = extractItemId(args[1]);
          self.snapshot = null;
          const before = (await this.loadDetails(self)).dates;
          const index = before.findIndex((row: IdentifiedDate) => row.id === targetId);
          if (index < 0) {
            throw new ExpoError('ERR_CONTACT_DETAIL', 'Contact detail changed or was removed');
          }
          const next: DateRowInput[] = [];
          for (let i = 0; i < before.length; i++) {
            if (i !== index) {
              const row = before[i];
              next.push({ id: row.id, date: { year: row.date.year, month: row.date.month, day: row.date.day }, label: row.label });
            }
          }
          await this.patchSelf(self, { dates: next });
          return null;
        });

        AsyncFunction('update', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const input = (args.length > 1 && args[1] ? args[1] : {}) as PersonInput;
          await this.updateContactRecord(buildResetPatch(self.id, input));
          self.snapshot = null;
          return null;
        });

        AsyncFunction('patch', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          const input = (args.length > 1 && args[1] ? args[1] : {}) as PersonInput;
          await this.patchSelf(self, input);
          return null;
        });

        AsyncFunction('delete', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoContactObject;
          await this.removeContactById(self.id);
          self.snapshot = null;
          return null;
        });
      });
    });
  }
}
