import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

class CategoryRecord {
  public identifier: string;
  public actions: Object[];
  public options: Object;

  constructor(identifier: string, actions: Object[], options: Object) {
    this.identifier = identifier;
    this.actions = actions;
    this.options = options;
  }
}

export class NotificationCategories extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationCategoriesModule');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'Category:';
      AsyncFunction('getNotificationCategoriesAsync', async (): Promise<Object[]> => {
        return store.all(prefix);
      });
      AsyncFunction('setNotificationCategoryAsync', async (args: Object[]): Promise<Object> => {
        const rawId = args.length > 0 ? args[0] : undefined;
        if (typeof rawId !== 'string' || (rawId as string).length === 0) {
          throw new ExpoError('ERR_NOTIFICATIONS_CATEGORY', 'Category identifier must be a non-empty string');
        }
        const rawActions = args.length > 1 ? args[1] : undefined;
        if (!Array.isArray(rawActions)) {
          throw new ExpoError('ERR_NOTIFICATIONS_CATEGORY', 'Category actions must be an array');
        }
        const id = rawId as string;
        const actions = rawActions as Object[];
        const emptyOptions: Record<string, Object> = {};
        const options: Object = args.length > 2 && args[2] !== undefined ? args[2] : emptyOptions;
        const record = new CategoryRecord(id, actions, options);
        store.save(prefix + id, record);
        return record;
      });
      AsyncFunction('deleteNotificationCategoryAsync', async (args: Object[]): Promise<boolean> => {
        const key = prefix + String(args[0]);
        const present = store.read(key) !== null;
        store.save(key, null);
        return present;
      });
    });
  }
}
