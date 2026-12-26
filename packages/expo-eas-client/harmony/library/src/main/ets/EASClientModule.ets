import { preferences } from '@kit.ArkData';
import { util } from '@kit.ArkTS';
import {
  Constant,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

function uniform(id: string): number {
  const hex = id.replace(/-/g, '');
  let value = BigInt('0x' + hex.substring(0, 16)) ^ BigInt('0x' + hex.substring(16));
  const mask = BigInt('0xffffffffffffffff');
  value = ((value ^ (value >> 30n)) * BigInt('0xbf58476d1ce4e5b9')) & mask;
  value = ((value ^ (value >> 27n)) * BigInt('0x94d049bb133111eb')) & mask;
  value = value ^ (value >> 31n);
  return Number(value >> 11n) / 9007199254740992;
}

export class EASClientModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('EASClient');
      const store = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-eas-client' });
      let id = store.getSync('clientID', '') as string;
      if (!id) {
        id = util.generateRandomUUID(true);
        store.putSync('clientID', id);
        store.flush().catch((error: Error) => console.warn(error.message));
      }
      Constant('clientID', (): string => id);
      Constant('deterministicUniformValue', (): number => uniform(id));
    });
  }
}
