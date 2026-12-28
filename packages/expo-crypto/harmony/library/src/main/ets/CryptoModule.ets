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
  requireBytes,
} from '@expo-rnoh/expo-modules-core';

function computeDigest(algorithm: string, bytes: Uint8Array): Uint8Array {
  const name = algorithm.replace('-', '');
  if (name !== 'SHA1' && name !== 'SHA256' && name !== 'SHA384' && name !== 'SHA512' && name !== 'MD5') {
    throw new ExpoError('ERR_CRYPTO', 'Digest algorithm not recognized: ' + algorithm);
  }
  const hash = cryptoFramework.createMd(name);
  if (bytes.byteLength > 0) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    hash.updateSync({ data: copy });
  }
  const out = hash.digestSync().data;
  const result = new Uint8Array(out.byteLength);
  result.set(out);
  return result;
}

function digestString(args: Object[]): string {
  const bytes = new util.TextEncoder().encodeInto(args[1] as string);
  const result = computeDigest(args[0] as string, bytes);
  const options = args.length > 2 && args[2] !== null && args[2] !== undefined
    ? (args[2] as Record<string, string>)
    : undefined;
  if (options !== undefined && options['encoding'] === 'base64') {
    return new util.Base64Helper().encodeToStringSync(result);
  }
  let hex = '';
  for (let i = 0; i < result.byteLength; i++) {
    hex += result[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export class CryptoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCrypto');
      Function('randomUUID', (): string => util.generateRandomUUID(true));
      Function('getRandomValues', (args: Object[]): Uint8Array => {
        const length = args[0] as number;
        if (!Number.isInteger(length) || length < 0 || length > 65536) {
          throw new ExpoError('ERR_CRYPTO', 'Invalid byte length');
        }
        if (length === 0) {
          return new Uint8Array(0);
        }
        const raw = cryptoFramework.createRandom().generateRandomSync(length).data;
        const copy = new Uint8Array(raw.byteLength);
        copy.set(raw);
        return copy;
      });
      Function('digestString', digestString);
      AsyncFunction('digestStringAsync', async (args: Object[]): Promise<string> => digestString(args));
      Function('digest', (args: Object[]): Uint8Array => {
        const input = requireBytes(args, 1, 'data');
        return computeDigest(args[0] as string, input);
      });
    });
  }
}
