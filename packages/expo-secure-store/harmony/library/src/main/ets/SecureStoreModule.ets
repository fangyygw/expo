import { userAuth } from '@kit.UserAuthenticationKit';
import { asset } from '@kit.AssetStoreKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { util } from '@kit.ArkTS';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

interface Options {
  keychainService?: string;
  requireAuthentication?: boolean;
  authenticationPrompt?: string;
  keychainAccessible?: number;
  accessGroup?: string;
}

const AFTER_FIRST_UNLOCK = 0;
const AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY = 1;
const ALWAYS = 2;
const WHEN_PASSCODE_SET_THIS_DEVICE_ONLY = 3;
const ALWAYS_THIS_DEVICE_ONLY = 4;
const WHEN_UNLOCKED = 5;
const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 6;

const MAX_SECRET_BYTES = 1024;
const MAX_TITLE_LENGTH = 500;
const BIOMETRIC_TRUST = userAuth.AuthTrustLevel.ATL3;

function readOptions(raw: Object | undefined): Options {
  if (raw !== undefined && raw !== null) {
    return raw as Options;
  }
  return {};
}

function buildQuery(key: string, options: Options): asset.AssetMap {
  const enc = new util.TextEncoder();
  const digest = cryptoFramework.createMd('SHA256');
  const service = options.keychainService ?? '';
  digest.updateSync({ data: enc.encodeInto(JSON.stringify(['expo-secure-store', service, key])) });
  const map: asset.AssetMap = new Map();
  map.set(asset.Tag.ALIAS, digest.digestSync().data);
  return map;
}

function resolveAccessibility(accessible?: number): asset.Accessibility {
  if (accessible === AFTER_FIRST_UNLOCK || accessible === AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY) {
    return asset.Accessibility.DEVICE_FIRST_UNLOCKED;
  }
  if (accessible === ALWAYS || accessible === ALWAYS_THIS_DEVICE_ONLY) {
    return asset.Accessibility.DEVICE_POWERED_ON;
  }
  return asset.Accessibility.DEVICE_UNLOCKED;
}

function enrolledBiometrics(): userAuth.UserAuthType[] {
  const types: userAuth.UserAuthType[] = [userAuth.UserAuthType.FACE, userAuth.UserAuthType.FINGERPRINT];
  return types.filter((type: userAuth.UserAuthType) => {
    try {
      userAuth.getAvailableStatus(type, BIOMETRIC_TRUST);
      return true;
    } catch (_error) {
      return false;
    }
  });
}

function createChallenge(): Uint8Array {
  try {
    return cryptoFramework.createRandom().generateRandomSync(32).data;
  } catch (_err) {
    return new Uint8Array(0);
  }
}

function resolvePromptTitle(prompt?: string): string {
  const trimmed = (prompt ?? '').trim();
  if (trimmed.length === 0) {
    return '验证后访问安全存储';
  }
  return trimmed.length > MAX_TITLE_LENGTH ? trimmed.slice(0, MAX_TITLE_LENGTH) : trimmed;
}

function assertSyncAllowed(options: Options): void {
  if (options.requireAuthentication) {
    throw new ExpoError(
      'ERR_SECURESTORE_ASYNC_REQUIRED',
      'Use the async API for biometric prompts on HarmonyOS'
    );
  }
}

export class SecureStoreModule extends Module {
  private active: userAuth.UserAuthInstance | undefined = undefined;
  private hasWritten: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSecureStore');

      Constant('AFTER_FIRST_UNLOCK', (): number => AFTER_FIRST_UNLOCK);
      Constant('AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY', (): number => AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY);
      Constant('ALWAYS', (): number => ALWAYS);
      Constant('WHEN_PASSCODE_SET_THIS_DEVICE_ONLY', (): number => WHEN_PASSCODE_SET_THIS_DEVICE_ONLY);
      Constant('ALWAYS_THIS_DEVICE_ONLY', (): number => ALWAYS_THIS_DEVICE_ONLY);
      Constant('WHEN_UNLOCKED', (): number => WHEN_UNLOCKED);
      Constant('WHEN_UNLOCKED_THIS_DEVICE_ONLY', (): number => WHEN_UNLOCKED_THIS_DEVICE_ONLY);

      Function('setValueWithKeySync', (args: Object[]) => {
        const options = readOptions(args.length > 2 ? args[2] : undefined);
        assertSyncAllowed(options);
        return this.writeAsset(args[0] as Object | null, args[1] as string, options);
      });

      Function('getValueWithKeySync', (args: Object[]) => {
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        assertSyncAllowed(options);
        try {
          return this.readAsset(args[0] as string, options);
        } catch (error) {
          if (error instanceof ExpoError) {
            const err = error as ExpoError;
            if (err.code === 'ERR_SECURESTORE_ACCESS_DENIED') {
              throw new ExpoError(
                'ERR_SECURESTORE_ASYNC_REQUIRED',
                'This item requires authentication; use getItemAsync on HarmonyOS'
              );
            }
            throw err;
          }
          throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', error as BusinessError);
        }
      });

      Function('canUseBiometricAuthentication', () => enrolledBiometrics().length > 0);

      AsyncFunction('setValueWithKeyAsync', async (args: Object[]) => {
        const options = readOptions(args.length > 2 ? args[2] : undefined);
        if (options.requireAuthentication) {
          await this.authenticate(createChallenge(), options);
        }
        return this.writeAsset(args[0] as Object | null, args[1] as string, options);
      });

      AsyncFunction('getValueWithKeyAsync', async (args: Object[]) => {
        const key = args[0] as string;
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        try {
          return this.readAsset(key, options);
        } catch (error) {
          if (error instanceof ExpoError) {
            const err = error as ExpoError;
            if (err.code === 'ERR_SECURESTORE_ACCESS_DENIED') {
              return await this.queryWithAuth(key, options);
            }
            throw err;
          }
          throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', error as BusinessError);
        }
      });

      AsyncFunction('deleteValueWithKeyAsync', async (args: Object[]) => {
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        return this.removeAsset(args[0] as string, options);
      });

      OnDestroy(() => {
        if (this.active !== undefined) {
          try {
            this.active.cancel();
          } catch (_err) {
            // Ignore cleanup errors on module teardown.
          }
          this.active = undefined;
        }
      });
    });
  }

  private wrapAssetError(code: string, action: string, error: BusinessError): ExpoError {
    if (error.code === asset.ErrorCode.STATUS_MISMATCH) {
      return new ExpoError(
        'ERR_SECURESTORE_STATUS_MISMATCH',
        `Failed to ${action} item: device lock or passcode requirement not satisfied (${error.code})`
      );
    }
    if (error.code === asset.ErrorCode.ACCESS_DENIED) {
      return new ExpoError(
        'ERR_SECURESTORE_ACCESS_DENIED',
        `Failed to ${action} item: authentication required or access denied (${error.code})`
      );
    }
    const detail = error.message ? `${error.message} (${error.code})` : `code ${error.code}`;
    return new ExpoError(code, `Failed to ${action} item in SecureStore: ${detail}`);
  }

  private removeAsset(key: string, options: Options): null {
    const map = buildQuery(key, options);
    try {
      asset.removeSync(map);
    } catch (error) {
      const err = error as BusinessError;
      if (
        err.code !== asset.ErrorCode.NOT_FOUND &&
        !(!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR)
      ) {
        throw this.wrapAssetError('ERR_SECURESTORE_DELETE_FAILED', 'delete', err);
      }
    }
    return null;
  }

  private writeAsset(rawValue: Object | null, key: string, options: Options): null {
    if (rawValue === null) {
      return this.removeAsset(key, options);
    }
    const encoded = new util.TextEncoder().encodeInto(JSON.stringify(rawValue));
    if (encoded.byteLength > MAX_SECRET_BYTES) {
      throw new ExpoError(
        'ERR_SECURESTORE_VALUE_TOO_LARGE',
        `Value size (${encoded.byteLength} bytes) exceeds HarmonyOS AssetStore 1024-byte limit`
      );
    }

    const map = buildQuery(key, options);
    map.set(asset.Tag.SECRET, encoded);
    map.set(asset.Tag.ACCESSIBILITY, resolveAccessibility(options.keychainAccessible));
    if (options.requireAuthentication) {
      map.set(asset.Tag.AUTH_TYPE, asset.AuthType.ANY);
      map.set(asset.Tag.REQUIRE_PASSWORD_SET, true);
    } else if (options.keychainAccessible === WHEN_PASSCODE_SET_THIS_DEVICE_ONLY) {
      map.set(asset.Tag.REQUIRE_PASSWORD_SET, true);
    }
    map.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE);
    try {
      asset.addSync(map);
      this.hasWritten = true;
    } catch (error) {
      throw this.wrapAssetError('ERR_SECURESTORE_WRITE_FAILED', 'write', error as BusinessError);
    }
    return null;
  }

  private readAsset(key: string, options: Options, challenge?: Uint8Array, token?: Uint8Array): string | null {
    const map = buildQuery(key, options);
    if (challenge !== undefined && token !== undefined) {
      map.set(asset.Tag.AUTH_CHALLENGE, challenge);
      map.set(asset.Tag.AUTH_TOKEN, token);
    }
    map.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL);
    try {
      const rows = asset.querySync(map);
      if (rows.length === 0) {
        return null;
      }
      const data = rows[0].get(asset.Tag.SECRET) as Uint8Array;
      const decoder = util.TextDecoder.create('utf-8', { ignoreBOM: true });
      return JSON.parse(decoder.decodeToString(data, { stream: false })) as string;
    } catch (error) {
      const err = error as BusinessError;
      if (
        err.code === asset.ErrorCode.NOT_FOUND ||
        (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR)
      ) {
        return null;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', err);
    }
  }

  private async queryWithAuth(key: string, options: Options): Promise<string | null> {
    let challenge: Uint8Array;
    try {
      challenge = await asset.preQuery(buildQuery(key, options));
    } catch (error) {
      const err = error as BusinessError;
      if (
        err.code === asset.ErrorCode.NOT_FOUND ||
        (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR)
      ) {
        return this.readAsset(key, options);
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'preQuery', err);
    }

    const handle: asset.AssetMap = new Map();
    handle.set(asset.Tag.AUTH_CHALLENGE, challenge);
    try {
      const token = await this.authenticate(challenge, options);
      return this.readAsset(key, options, challenge, token);
    } finally {
      try {
        await asset.postQuery(handle);
      } catch (_postErr) {
        // Ignore postQuery cleanup errors so primary errors are preserved.
      }
    }
  }

  private async authenticate(challenge: Uint8Array, options: Options): Promise<Uint8Array> {
    if (this.active !== undefined) {
      throw new ExpoError('ERR_SECURESTORE_BUSY', 'Authentication in progress');
    }
    const types = enrolledBiometrics();
    if (types.length === 0) {
      throw new ExpoError('ERR_SECURESTORE_AUTH_UNAVAILABLE', 'No suitable biometric enrollment');
    }

    const params: userAuth.AuthParam = {
      challenge: challenge,
      authType: types,
      authTrustLevel: BIOMETRIC_TRUST,
    };
    const widget: userAuth.WidgetParam = {
      title: resolvePromptTitle(options.authenticationPrompt),
    };

    let instance: userAuth.UserAuthInstance;
    try {
      instance = userAuth.getUserAuthInstance(params, widget);
    } catch (error) {
      const err = error as BusinessError;
      throw new ExpoError(
        'ERR_SECURESTORE_AUTH_FAILED',
        `Unable to start biometric authentication (${err.code})`
      );
    }

    this.active = instance;
    try {
      return await new Promise<Uint8Array>((resolve, reject) => {
        let settled = false;
        const resolveOnce = (token: Uint8Array): void => {
          if (!settled) {
            settled = true;
            resolve(token);
          }
        };
        const rejectOnce = (err: ExpoError): void => {
          if (!settled) {
            settled = true;
            reject(err);
          }
        };

        try {
          instance.on('result', {
            onResult: (result: userAuth.UserAuthResult) => {
              if (result.result === userAuth.UserAuthResultCode.SUCCESS && result.token !== undefined) {
                resolveOnce(result.token);
              } else if (result.result === userAuth.UserAuthResultCode.CANCELED) {
                rejectOnce(new ExpoError('ERR_SECURESTORE_AUTH_CANCELED', 'Biometric authentication canceled'));
              } else {
                rejectOnce(
                  new ExpoError(
                    'ERR_SECURESTORE_AUTH_FAILED',
                    `Biometric authentication failed (${result.result})`
                  )
                );
              }
            },
          });
          instance.start();
        } catch (error) {
          const err = error as BusinessError;
          rejectOnce(
            new ExpoError('ERR_SECURESTORE_AUTH_FAILED', `Biometric authentication failed (${err.code})`)
          );
        }
      });
    } finally {
      this.active = undefined;
      try {
        instance.off('result');
      } catch (_err) {
        // Ignore cleanup errors if the session was already released.
      }
    }
  }
}
