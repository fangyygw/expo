import { minorsProtection } from '@kit.AccountKit';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

class RangeResult {
  public lowerBound: number | null = null;
  public upperBound: number | null = null;
  public ageRangeDeclaration: string | null = null;
}

function isMinorsModeSupported(): boolean {
  if (!canIUse('SystemCapability.AuthenticationServices.HuaweiID.MinorsProtection')) {
    return false;
  }
  try {
    return minorsProtection.supportMinorsMode();
  } catch {
    return false;
  }
}

export class AgeRangeModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAgeRange');
      AsyncFunction('isEligibleForAgeFeaturesAsync', async (): Promise<boolean> => {
        return isMinorsModeSupported();
      });
      AsyncFunction('requestAgeRangeAsync', async (): Promise<RangeResult> => {
        const range = new RangeResult();
        if (!isMinorsModeSupported()) {
          return range;
        }
        const state = await minorsProtection.getMinorsProtectionInfo();
        if (state.minorsProtectionMode && state.ageGroup) {
          range.lowerBound = state.ageGroup.lowerAge;
          range.upperBound = state.ageGroup.upperAge;
        }
        return range;
      });
    });
  }
}
