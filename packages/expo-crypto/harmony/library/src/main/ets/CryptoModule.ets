import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

function digest(algorithm: string, bytes: Uint8Array): Uint8Array {
  const name = algorithm.replace('-', '');
  if (!['SHA1', 'SHA256', 'SHA384', 'SHA512', 'MD5'].includes(name)) {
    throw new ExpoError('ERR_CRYPTO', 'Digest algorithm is not available');
  }
  const hash = cryptoFramework.createMd(name);
  if (bytes.length > 0) hash.updateSync({ data: bytes });
  return hash.digestSync().data;
}

function digestString(args: Object[]): string {
  const bytes = new util.TextEncoder().encodeInto(args[1] as string);
  const result = digest(args[0] as string, bytes);
  const options = args[2] as Record<string, string>;
  if (options?.['encoding'] === 'base64') {
    return new util.Base64Helper().encodeToStringSync(result);
  }
  let hex = '';
  result.forEach((byte: number) => {
    hex += byte.toString(16).padStart(2, '0');
  });
  return hex;
}

export class CryptoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCrypto');
      Function('randomUUID', () => util.generateRandomUUID(true));
      Function('getRandomValues', (args: Object[]) => {
        const length = args[0] as number;
        if (!Number.isInteger(length) || length < 0 || length > 65536) {
          throw new ExpoError('ERR_CRYPTO', 'Invalid byte length');
        }
        if (length === 0) return new Array<number>();
        return Array.from(cryptoFramework.createRandom().generateRandomSync(length).data);
      });
      Function('digestString', digestString);
      AsyncFunction('digestStringAsync', async (args: Object[]) => digestString(args));
      Function('digest', (args: Object[]) => {
        const input = new Uint8Array(args[1] as number[]);
        return Array.from(digest(args[0] as string, input));
      });
    });
  }
}
