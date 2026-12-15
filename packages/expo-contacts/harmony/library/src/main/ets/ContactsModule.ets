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
class Person {
  public id: string;
  public givenName: string;
  public familyName: string;
  public fullName: string;
  public firstName: string;
  public lastName: string;
  public name: string;
  public emails: Email[];
  public phones: Phone[];
  public phoneNumbers: Phone[];
  public contactType: string = 'person';
  constructor(value: contact.Contact) {
    this.id = value.key || String(value.id);
    this.givenName = value.name?.givenName ?? '';
    this.familyName = value.name?.familyName ?? '';
    this.fullName = value.name?.fullName ?? '';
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
function assign(person: Person, record: contact.Contact): void {
  const name = record.name ?? new contact.Name();
  name.givenName = person.givenName ?? person.firstName ?? name.givenName;
  name.familyName = person.familyName ?? person.lastName ?? name.familyName;
  name.fullName = person.fullName ?? person.name ?? [name.givenName ?? '',name.familyName ?? ''].join(' ').trim();
  record.name = name;
  const phones = person.phones ?? person.phoneNumbers;
  if (phones) {
    record.phoneNumbers = phones.map((phone: Phone) => {
      const number = new contact.PhoneNumber();
      number.phoneNumber = phone.number;
      number.labelName = phone.label;
      return number;
    });
  }
  if (person.emails) {
    record.emails = person.emails.map((item: Email) => {
      const email = new contact.Email();
      email.email = item.address ?? item.email;
      email.labelName = item.label;
      return email;
    });
  }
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
      const rows = all.map((entry: contact.Contact) => new Person(entry)).filter((person: Person) => {
        return (!opts?.name || person.fullName.includes(opts.name)) && (!opts?.id || person.id === opts.id);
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
      assign(updates,entry);
      await contact.updateContact(context.ability,entry);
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
