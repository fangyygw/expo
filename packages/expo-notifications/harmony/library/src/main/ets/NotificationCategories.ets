import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class NotificationCategories extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationCategoriesModule');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'Category:';
      AsyncFunction('getNotificationCategoriesAsync', async (): Promise<Object[]> => {
        return store.all(prefix);
      });
      AsyncFunction('getNotificationCategoryAsync', async (args: Object[]): Promise<Object | null> => {
        return store.read(prefix + String(args[0]));
      });
      AsyncFunction('setNotificationCategoryAsync', async (args: Object[]): Promise<Record<string, Object>> => {
        const id = args[0] as string;
        const record: Record<string, Object> = { 'identifier': id, 'actions': args[1], 'options': args[2] };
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
