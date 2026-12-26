import { ContactsModule } from './ContactsModule';

export class ContactsNextModule extends ContactsModule {
  protected override moduleName(): string {
    return 'ExpoContactsNext';
  }
}
