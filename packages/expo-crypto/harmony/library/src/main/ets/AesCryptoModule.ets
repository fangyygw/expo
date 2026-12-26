import { cryptoFramework as crypto } from '@kit.CryptoArchitectureKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

function algorithm(size: number): string {
  if (![128, 192, 256].includes(size)) {
    throw new ExpoError('ERR_CRYPTO_KEY', 'Invalid AES key size');
  }
  return 'AES' + String(size);
}

class KeyRef {
  public id: number;
  public size: number;
  constructor(context: ExpoModuleContext, key: crypto.SymKey, size: number) {
    this.size = size;
    this.id = context.resources.retain('aes', key, () => key.clearMem());
  }
}

export class AesCryptoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCryptoAES');
      AsyncFunction('generate', async (args: Object[]) => {
        const size = args[0] as number;
        const key = await crypto.createSymKeyGenerator(algorithm(size)).generateSymKey();
        return new KeyRef(this.appContext, key, size);
      });
      AsyncFunction('importKey', async (args: Object[]) => {
        const bytes = new Uint8Array(args[0] as number[]);
        const size = bytes.byteLength * 8;
        const key = await crypto.createSymKeyGenerator(algorithm(size)).convertKey({ data: bytes });
        return new KeyRef(this.appContext, key, size);
      });
      AsyncFunction('bytes', async (args: Object[]) => {
        const key = this.appContext.resources.get(args[0] as number, 'aes') as crypto.SymKey;
        return Array.from(key.getEncoded().data);
      });
      AsyncFunction('encryptAsync', (args: Object[]) => this.run(args, true));
      AsyncFunction('decryptAsync', (args: Object[]) => this.run(args, false));
    });
  }

  private async run(args: Object[], encrypt: boolean): Promise<number[]> {
    const key = this.context.resources.get(args[0] as number, 'aes') as crypto.SymKey;
    const cipher = crypto.createCipher(algorithm(args[1] as number) + '|GCM|NoPadding');
    const tag = encrypt ? new Uint8Array(16) : new Uint8Array(args[5] as number[]);
    if (tag.length !== 16) throw new ExpoError('ERR_CRYPTO_TAG', 'Expected a 16 byte GCM tag');
    const params: crypto.GcmParamsSpec = {
      algName: 'GcmParamsSpec',
      iv: { data: new Uint8Array(args[2] as number[]) },
      aad: { data: new Uint8Array(args[3] as number[]) },
      authTag: { data: tag }
    };
    const mode = encrypt ? crypto.CryptoMode.ENCRYPT_MODE : crypto.CryptoMode.DECRYPT_MODE;
    await cipher.init(mode, key, params);
    const input = new Uint8Array(args[4] as number[]);
    const result = await cipher.doFinal(input.length ? { data: input } : null);
    return Array.from(result.data);
  }
}
