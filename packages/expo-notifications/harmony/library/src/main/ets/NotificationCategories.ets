import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class NotificationCategories extends ExpoModule {
  public name: string = 'ExpoNotificationCategoriesModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    const prefix: string = 'Category:';
    this.methods.set('getNotificationCategoriesAsync', async () => store.all(prefix));
    this.methods.set('getNotificationCategoryAsync', async (args: Object[]) => store.read(prefix + String(args[0])));
    this.methods.set('setNotificationCategoryAsync', async (args: Object[]) => {
      const id = args[0] as string;
      const record: Record<string,Object> = { 'identifier': id, 'actions': args[1], 'options': args[2] };
      store.save(prefix + id,record);
      return record;
    });
    this.methods.set('deleteNotificationCategoryAsync', async (args: Object[]) => {
      const key = prefix + String(args[0]);
      const present = store.read(key) !== null;
      store.save(key,null);
      return present;
    });
  }
}
