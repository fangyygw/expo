import { commentManager } from '@kit.AppGalleryKit';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class StoreReviewModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoStoreReview');
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => {
        return canIUse('SystemCapability.AppGalleryService.Distribution.Comment');
      });
      AsyncFunction('requestReview', async (): Promise<null> => {
        try {
          await commentManager.showCommentDialog(context.ability);
        } catch (error) {
          const err = error as BusinessError;
          throw new ExpoError(
            'ERR_STORE_REVIEW_FAILED',
            'Store review dialog unavailable (code ' + String(err.code) + '): ' + err.message
          );
        }
        return null;
      });
    });
  }
}
