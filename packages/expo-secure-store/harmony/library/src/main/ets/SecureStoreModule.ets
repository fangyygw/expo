import { userAuth } from '@kit.UserAuthenticationKit';
import { asset } from '@kit.AssetStoreKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { util } from '@kit.ArkTS';
import { BusinessError } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface Options {
  keychainService?: string;
  requireAuthentication?: boolean;
  authenticationPrompt?: string;
}

function query(key: string, options: Options): asset.AssetMap {
  const enc = new util.TextEncoder();
  const digest = cryptoFramework.createMd('SHA256');
  digest.updateSync({ data: enc.encodeInto(JSON.stringify(['expo-secure-store', options?.keychainService ?? '', key])) });
  const map: asset.AssetMap = new Map();
  map.set(asset.Tag.ALIAS, digest.digestSync().data);
  return map;
}

function remove(key: string, options: Options): null {
  const map = query(key, options);
  try {
    asset.removeSync(map);
  } catch (error) {
    if ((error as BusinessError).code !== asset.ErrorCode.NOT_FOUND) throw error as Error;
  }
  return null;
}

function set(args: Object[]): null {
  const key = args[1] as string;
  const options = args[2] as Options;
  if (args[0] === null) return remove(key, options);
  const map = query(key, options);
  const value = new util.TextEncoder().encodeInto(JSON.stringify(args[0]));
  map.set(asset.Tag.SECRET, value);
  map.set(asset.Tag.ACCESSIBILITY, asset.Accessibility.DEVICE_UNLOCKED);
  if (options?.requireAuthentication) {
    map.set(asset.Tag.AUTH_TYPE, asset.AuthType.ANY);
    map.set(asset.Tag.REQUIRE_PASSWORD_SET, true);
  }
  map.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE);
  asset.addSync(map);
  return null;
}

function get(args: Object[], challenge?: Uint8Array, token?: Uint8Array): string | null {
  const map = query(args[0] as string, args[1] as Options);
  if (challenge && token) {
    map.set(asset.Tag.AUTH_CHALLENGE, challenge);
    map.set(asset.Tag.AUTH_TOKEN, token);
  }
  map.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL);
  try {
    const rows = asset.querySync(map);
    if (rows.length === 0) return null;
    const data = rows[0].get(asset.Tag.SECRET) as Uint8Array;
    return JSON.parse(util.TextDecoder.create('utf-8').decodeToString(data)) as string;
  } catch (error) {
    if ((error as BusinessError).code === asset.ErrorCode.NOT_FOUND) return null;
    throw error as Error;
  }
}

const trust = userAuth.AuthTrustLevel.ATL3;

function enrolled(): userAuth.UserAuthType[] {
  const types: userAuth.UserAuthType[] = [userAuth.UserAuthType.FACE, userAuth.UserAuthType.FINGERPRINT];
  return types.filter((type: userAuth.UserAuthType) => {
    try {
      userAuth.getAvailableStatus(type, trust);
      return true;
    } catch (error) {
      return false;
    }
  });
}

function requireAsync(options?: Options): void {
  if (options?.requireAuthentication) {
    throw new ExpoError('ERR_SECURESTORE_ASYNC_REQUIRED', 'Use the async API for biometric prompts on HarmonyOS');
  }
}

export class SecureStoreModule extends ExpoModule {
  public name: string = 'ExpoSecureStore';
  private active?: userAuth.UserAuthInstance;
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('setValueWithKeySync', (args: Object[]) => {
      requireAsync(args[2] as Options);
      return set(args);
    });
    this.syncMethods.set('getValueWithKeySync', (args: Object[]) => {
      requireAsync(args[1] as Options);
      return get(args);
    });
    this.syncMethods.set('canUseBiometricAuthentication', () => enrolled().length > 0);
    this.methods.set('setValueWithKeyAsync', async (args: Object[]) => {
      const options = args[2] as Options;
      if (options?.requireAuthentication) {
        await this.authenticate(cryptoFramework.createRandom().generateRandomSync(32).data, options);
      }
      return set(args);
    });
    this.methods.set('getValueWithKeyAsync', async (args: Object[]) => {
      const options = args[1] as Options;
      if (!options?.requireAuthentication) return get(args);
      let challenge: Uint8Array;
      try {
        challenge = await asset.preQuery(query(args[0] as string, options));
      } catch (error) {
        if ((error as BusinessError).code === asset.ErrorCode.NOT_FOUND) return null;
        throw error as Error;
      }
      const handle: asset.AssetMap = new Map();
      handle.set(asset.Tag.AUTH_CHALLENGE, challenge);
      try {
        const token = await this.authenticate(challenge, options);
        return get(args, challenge, token);
      } finally {
        await asset.postQuery(handle);
      }
    });
    this.methods.set('deleteValueWithKeyAsync', async (args: Object[]) => remove(args[0] as string, args[1] as Options));
  }
  private async authenticate(challenge: Uint8Array, options: Options): Promise<Uint8Array> {
    if (this.active) throw new ExpoError('ERR_SECURESTORE_BUSY', 'Authentication in progress');
    const types = enrolled();
    if (!types.length) throw new ExpoError('ERR_SECURESTORE_AUTH_UNAVAILABLE', 'No suitable biometric enrollment');
    const params: userAuth.AuthParam = { challenge: challenge, authType: types, authTrustLevel: trust };
    const widget: userAuth.WidgetParam = { title: options.authenticationPrompt || '验证后访问安全存储' };
    const instance = userAuth.getUserAuthInstance(params, widget);
    this.active = instance;
    try {
      return await new Promise<Uint8Array>((resolve,reject) => {
        instance.on('result', { onResult: (result: userAuth.UserAuthResult) => {
          if (result.result === userAuth.UserAuthResultCode.SUCCESS && result.token) resolve(result.token);
          else reject(new ExpoError('ERR_SECURESTORE_AUTH_FAILED', 'Biometric authentication failed or cancelled'));
        }});
        instance.start();
      });
    } finally {
      this.active = undefined;
      instance.off('result');
    }
  }
  public override destroy(): void {
    this.active?.cancel();
  }
}
