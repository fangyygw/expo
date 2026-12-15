import { minorsProtection } from '@kit.AccountKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class RangeResult {
  public lowerBound: number | null = null;
  public upperBound: number | null = null;
  public ageRangeDeclaration: string | null = null;
}

export class AgeRangeModule extends ExpoModule {
  public name: string = 'ExpoAgeRange';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('isEligibleForAgeFeaturesAsync', async (): Promise<boolean> => minorsProtection.supportMinorsMode());
    this.methods.set('requestAgeRangeAsync', async (): Promise<RangeResult> => {
      const range = new RangeResult();
      if (!minorsProtection.supportMinorsMode()) return range;
      const state = await minorsProtection.getMinorsProtectionInfo();
      if (state.minorsProtectionMode && state.ageGroup) {
        range.lowerBound = state.ageGroup.lowerAge;
        range.upperBound = state.ageGroup.upperAge;
      }
      return range;
    });
  }
}
