import { commentManager } from '@kit.AppGalleryKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class StoreReviewModule extends ExpoModule {
  public name: string = 'ExpoStoreReview';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => {
      return canIUse('SystemCapability.AppGalleryService.Distribution.Comment');
    });
    this.methods.set('requestReview', async (): Promise<null> => {
      await commentManager.showCommentDialog(context.ability);
      return null;
    });
  }
}
