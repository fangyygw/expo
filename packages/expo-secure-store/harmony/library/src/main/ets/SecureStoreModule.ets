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

interface BiometricInspection {
  types: userAuth.UserAuthType[];
  error: ExpoError | null;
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
const RAW_UTF8_PREFIX = 0x00;
const ASSET_PARAM_VERIFICATION_FAILED_CODE = 24000018;

enum AssetAuthState {
  NOT_FOUND = 0,
  NO_AUTH = 1,
  AUTH_REQUIRED = 2,
}

function readOptions(raw: Object | undefined): Options {
  if (raw !== undefined && raw !== null) {
    const opts = raw as Options;
    if (opts.keychainAccessible !== undefined) {
      const acc = opts.keychainAccessible;
      if (
        typeof acc !== 'number' ||
        !Number.isInteger(acc) ||
        acc < AFTER_FIRST_UNLOCK ||
        acc > WHEN_UNLOCKED_THIS_DEVICE_ONLY
      ) {
        throw new ExpoError('ERR_SECURESTORE_INVALID_OPTIONS', 'Invalid keychainAccessible option');
      }
    }
    return opts;
  }
  return {};
}

function requireKey(raw: Object | undefined): string {
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new ExpoError(
      'ERR_SECURESTORE_INVALID_KEY',
      'Invalid key provided to SecureStore. Keys must be non-empty strings.'
    );
  }
  return raw as string;
}

function validateValue(raw: Object | null | undefined): string | null {
  if (raw === null) {
    return null;
  }
  if (typeof raw !== 'string') {
    throw new ExpoError(
      'ERR_SECURESTORE_INVALID_VALUE',
      'Invalid value provided to SecureStore. Values must be strings.'
    );
  }
  return raw as string;
}

function encodeUtf8(value: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    let code = value.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6));
      bytes.push(0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 < value.length) {
        const next = value.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
          i++;
          bytes.push(0xf0 | (code >> 18));
          bytes.push(0x80 | ((code >> 12) & 0x3f));
          bytes.push(0x80 | ((code >> 6) & 0x3f));
          bytes.push(0x80 | (code & 0x3f));
          continue;
        }
      }
      bytes.push(0xef, 0xbf, 0xbd);
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      bytes.push(0xef, 0xbf, 0xbd);
    } else {
      bytes.push(0xe0 | (code >> 12));
      bytes.push(0x80 | ((code >> 6) & 0x3f));
      bytes.push(0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function encodeSecret(value: string): Uint8Array {
  const raw = encodeUtf8(value);
  const totalBytes = raw.byteLength + 1;
  if (totalBytes > MAX_SECRET_BYTES) {
    throw new ExpoError(
      'ERR_SECURESTORE_VALUE_TOO_LARGE',
      `Value size (${raw.byteLength} bytes + 1-byte header) exceeds HarmonyOS AssetStore 1024-byte limit`
    );
  }
  const framed = new Uint8Array(totalBytes);
  framed[0] = RAW_UTF8_PREFIX;
  framed.set(raw, 1);
  return framed;
}

function decodeSecret(data: Uint8Array | undefined): string | null {
  if (data === undefined || data.byteLength === 0) {
    return null;
  }
  const decoder = util.TextDecoder.create('utf-8', { ignoreBOM: true });
  if (data[0] === RAW_UTF8_PREFIX) {
    if (data.byteLength === 1) {
      return '';
    }
    return decoder.decodeToString(data.subarray(1), { stream: false });
  }
  const text = decoder.decodeToString(data, { stream: false });
  try {
    const parsed: Object | null = JSON.parse(text) as Object | null;
    return typeof parsed === 'string' ? (parsed as string) : text;
  } catch (_err) {
    return text;
  }
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function readEnrolledStateSnapshot(types: userAuth.UserAuthType[]): Uint8Array | undefined {
  if (types.length === 0) {
    return undefined;
  }
  try {
    const entries: string[] = [];
    for (let i = 0; i < types.length; i++) {
      const authType = types[i];
      const state = userAuth.getEnrolledState(authType);
      entries.push(`${authType}:${state.credentialDigest}:${state.credentialCount}`);
    }
    if (entries.length === 0) {
      return undefined;
    }
    return encodeUtf8(entries.join(','));
  } catch (_err) {
    return undefined;
  }
}

function buildQuery(key: string, options: Options): asset.AssetMap {
  const digest = cryptoFramework.createMd('SHA256');
  const service = options.keychainService ?? '';
  digest.updateSync({ data: encodeUtf8(JSON.stringify(['expo-secure-store', service, key])) });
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

function inspectBiometrics(): BiometricInspection {
  const candidates: userAuth.UserAuthType[] = [
    userAuth.UserAuthType.FACE,
    userAuth.UserAuthType.FINGERPRINT,
  ];
  const types: userAuth.UserAuthType[] = [];
  let specificError: ExpoError | null = null;
  for (let i = 0; i < candidates.length; i++) {
    const type = candidates[i];
    try {
      userAuth.getAvailableStatus(type, BIOMETRIC_TRUST);
      types.push(type);
    } catch (error) {
      const code = (error as BusinessError).code;
      if (code === asset.ErrorCode.PERMISSION_DENIED) {
        specificError = new ExpoError(
          'ERR_SECURESTORE_PERMISSION_DENIED',
          'Biometric permission denied (ohos.permission.ACCESS_BIOMETRIC)'
        );
      } else if (code === userAuth.UserAuthResultCode.LOCKED && specificError === null) {
        specificError = new ExpoError(
          'ERR_SECURESTORE_AUTH_LOCKED',
          `Biometric authentication is locked (${code})`
        );
      } else if (code === userAuth.UserAuthResultCode.PIN_EXPIRED && specificError === null) {
        specificError = new ExpoError(
          'ERR_SECURESTORE_AUTH_PIN_EXPIRED',
          `Device passcode has expired (${code})`
        );
      }
    }
  }
  return { types: types, error: specificError };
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
  private activeReject: ((err: ExpoError) => void) | undefined = undefined;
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
        const value = validateValue(args.length > 0 ? (args[0] as Object | null) : undefined);
        const key = requireKey(args.length > 1 ? args[1] : undefined);
        const options = readOptions(args.length > 2 ? args[2] : undefined);
        assertSyncAllowed(options);
        return this.writeAssetSync(value, key, options);
      });

      Function('getValueWithKeySync', (args: Object[]) => {
        const key = requireKey(args.length > 0 ? args[0] : undefined);
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        assertSyncAllowed(options);
        try {
          return this.readAssetSync(key, options);
        } catch (error) {
          if (error instanceof ExpoError) {
            const err = error as ExpoError;
            let needsAuth = err.code === 'ERR_SECURESTORE_ACCESS_DENIED';
            if (err.code === 'ERR_SECURESTORE_INVALID_ARGUMENT') {
              const authState = this.inspectAssetAuthStateSync(key, options);
              if (authState === AssetAuthState.NOT_FOUND) {
                return null;
              }
              needsAuth = authState === AssetAuthState.AUTH_REQUIRED;
            }
            if (needsAuth) {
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

      Function('canUseBiometricAuthentication', () => inspectBiometrics().types.length > 0);

      AsyncFunction('setValueWithKeyAsync', async (args: Object[]) => {
        const value = validateValue(args.length > 0 ? (args[0] as Object | null) : undefined);
        const key = requireKey(args.length > 1 ? args[1] : undefined);
        const options = readOptions(args.length > 2 ? args[2] : undefined);
        if (value === null) {
          return await this.removeAssetAsync(key, options);
        }
        const encoded = encodeSecret(value);
        let enrollmentSnapshot: Uint8Array | undefined = undefined;
        if (options.requireAuthentication) {
          await this.authenticate(createChallenge(), options);
          enrollmentSnapshot = readEnrolledStateSnapshot(inspectBiometrics().types);
        }
        return await this.writeEncodedAssetAsync(encoded, key, options, enrollmentSnapshot);
      });

      AsyncFunction('getValueWithKeyAsync', async (args: Object[]) => {
        const key = requireKey(args.length > 0 ? args[0] : undefined);
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        if (options.requireAuthentication) {
          const authState = await this.inspectAssetAuthStateAsync(key, options);
          if (authState === AssetAuthState.NOT_FOUND) {
            return null;
          }
          if (authState === AssetAuthState.AUTH_REQUIRED) {
            return await this.queryWithAuth(key, options);
          }
        }
        try {
          const row = await this.readAssetRowAsync(key, options);
          if (row === null) {
            return null;
          }
          const data = row.get(asset.Tag.SECRET) as Uint8Array | undefined;
          return decodeSecret(data);
        } catch (error) {
          if (error instanceof ExpoError) {
            const err = error as ExpoError;
            if (err.code === 'ERR_SECURESTORE_ACCESS_DENIED') {
              return await this.queryWithAuth(key, options);
            }
            if (err.code === 'ERR_SECURESTORE_INVALID_ARGUMENT') {
              const authState = await this.inspectAssetAuthStateAsync(key, options);
              if (authState === AssetAuthState.NOT_FOUND) {
                return null;
              }
              if (authState === AssetAuthState.AUTH_REQUIRED) {
                return await this.queryWithAuth(key, options);
              }
            }
            throw err;
          }
          throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', error as BusinessError);
        }
      });

      AsyncFunction('deleteValueWithKeyAsync', async (args: Object[]) => {
        const key = requireKey(args.length > 0 ? args[0] : undefined);
        const options = readOptions(args.length > 1 ? args[1] : undefined);
        return await this.removeAssetAsync(key, options);
      });

      OnDestroy(() => {
        this.cancelActive();
      });
    });
  }

  private cancelActive(): void {
    const instance = this.active;
    const rejectFn = this.activeReject;
    this.active = undefined;
    this.activeReject = undefined;
    if (instance !== undefined) {
      try {
        instance.off('result');
      } catch (_err) {
        // Ignore cleanup errors on module teardown.
      }
      try {
        instance.cancel();
      } catch (_err) {
        // Ignore cleanup errors on module teardown.
      }
    }
    if (rejectFn !== undefined) {
      rejectFn(new ExpoError('ERR_SECURESTORE_AUTH_CANCELED', 'User canceled the authentication'));
    }
  }

  private wrapAssetError(code: string, action: string, error: BusinessError): ExpoError {
    if (error.code === asset.ErrorCode.PERMISSION_DENIED) {
      return new ExpoError(
        'ERR_SECURESTORE_PERMISSION_DENIED',
        `Failed to ${action} item: permission denied (${error.code})`
      );
    }
    if (
      error.code === asset.ErrorCode.INVALID_ARGUMENT ||
      error.code === ASSET_PARAM_VERIFICATION_FAILED_CODE
    ) {
      const detail = error.message ? `${error.message} (${error.code})` : `code ${error.code}`;
      return new ExpoError(
        'ERR_SECURESTORE_INVALID_ARGUMENT',
        `Failed to ${action} item in SecureStore: ${detail}`
      );
    }
    if (error.code === asset.ErrorCode.LIMIT_EXCEEDED) {
      return new ExpoError(
        'ERR_SECURESTORE_BUSY',
        `Failed to ${action} item: AssetStore preQuery cache limit exceeded (${error.code})`
      );
    }
    if (error.code === asset.ErrorCode.SERVICE_UNAVAILABLE) {
      return new ExpoError(
        'ERR_SECURESTORE_UNAVAILABLE',
        `Failed to ${action} item: AssetStore is unavailable (${error.code})`
      );
    }
    if (error.code === asset.ErrorCode.DATA_CORRUPTED) {
      return new ExpoError(
        'ERR_SECURESTORE_CORRUPTED',
        `Failed to ${action} item: AssetStore data is corrupted (${error.code})`
      );
    }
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

  private buildWriteMap(
    encoded: Uint8Array,
    key: string,
    options: Options,
    enrollmentSnapshot?: Uint8Array
  ): asset.AssetMap {
    const map = buildQuery(key, options);
    map.set(asset.Tag.SECRET, encoded);
    map.set(asset.Tag.ACCESSIBILITY, resolveAccessibility(options.keychainAccessible));
    if (options.requireAuthentication) {
      map.set(asset.Tag.AUTH_TYPE, asset.AuthType.ANY);
      map.set(asset.Tag.REQUIRE_PASSWORD_SET, true);
      if (enrollmentSnapshot !== undefined && enrollmentSnapshot.byteLength > 0) {
        map.set(asset.Tag.DATA_LABEL_CRITICAL_1, enrollmentSnapshot);
      }
    } else if (options.keychainAccessible === WHEN_PASSCODE_SET_THIS_DEVICE_ONLY) {
      map.set(asset.Tag.REQUIRE_PASSWORD_SET, true);
    }
    map.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE);
    return map;
  }

  private buildReadMap(key: string, options: Options, challenge?: Uint8Array, token?: Uint8Array): asset.AssetMap {
    const map = buildQuery(key, options);
    if (challenge !== undefined && token !== undefined) {
      map.set(asset.Tag.AUTH_CHALLENGE, challenge);
      map.set(asset.Tag.AUTH_TOKEN, token);
    }
    map.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL);
    return map;
  }

  private buildAttributesReadMap(key: string, options: Options): asset.AssetMap {
    const map = buildQuery(key, options);
    map.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ATTRIBUTES);
    return map;
  }

  private inspectAssetAuthStateSync(key: string, options: Options): AssetAuthState {
    const map = this.buildAttributesReadMap(key, options);
    try {
      const rows = asset.querySync(map);
      this.hasWritten = true;
      if (rows.length === 0) {
        return AssetAuthState.NOT_FOUND;
      }
      const authType = rows[0].get(asset.Tag.AUTH_TYPE) as number | undefined;
      if (authType !== undefined && authType !== asset.AuthType.NONE) {
        return AssetAuthState.AUTH_REQUIRED;
      }
      return AssetAuthState.NO_AUTH;
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
        return AssetAuthState.NOT_FOUND;
      }
      if (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR) {
        return AssetAuthState.NOT_FOUND;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'inspect', err);
    }
  }

  private async inspectAssetAuthStateAsync(key: string, options: Options): Promise<AssetAuthState> {
    const map = this.buildAttributesReadMap(key, options);
    try {
      const rows = await asset.query(map);
      this.hasWritten = true;
      if (rows.length === 0) {
        return AssetAuthState.NOT_FOUND;
      }
      const authType = rows[0].get(asset.Tag.AUTH_TYPE) as number | undefined;
      if (authType !== undefined && authType !== asset.AuthType.NONE) {
        return AssetAuthState.AUTH_REQUIRED;
      }
      return AssetAuthState.NO_AUTH;
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
        return AssetAuthState.NOT_FOUND;
      }
      if (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR) {
        return AssetAuthState.NOT_FOUND;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'inspect', err);
    }
  }

  private removeAssetSync(key: string, options: Options): null {
    const map = buildQuery(key, options);
    try {
      asset.removeSync(map);
      this.hasWritten = true;
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
      } else if (!(!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR)) {
        throw this.wrapAssetError('ERR_SECURESTORE_DELETE_FAILED', 'delete', err);
      }
    }
    return null;
  }

  private async removeAssetAsync(key: string, options: Options): Promise<null> {
    const map = buildQuery(key, options);
    try {
      await asset.remove(map);
      this.hasWritten = true;
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
      } else if (!(!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR)) {
        throw this.wrapAssetError('ERR_SECURESTORE_DELETE_FAILED', 'delete', err);
      }
    }
    return null;
  }

  private writeAssetSync(value: string | null, key: string, options: Options): null {
    if (value === null) {
      return this.removeAssetSync(key, options);
    }
    const encoded = encodeSecret(value);
    const map = this.buildWriteMap(encoded, key, options);
    try {
      asset.addSync(map);
      this.hasWritten = true;
    } catch (error) {
      throw this.wrapAssetError('ERR_SECURESTORE_WRITE_FAILED', 'write', error as BusinessError);
    }
    return null;
  }

  private async writeEncodedAssetAsync(
    encoded: Uint8Array,
    key: string,
    options: Options,
    enrollmentSnapshot?: Uint8Array
  ): Promise<null> {
    const map = this.buildWriteMap(encoded, key, options, enrollmentSnapshot);
    try {
      await asset.add(map);
      this.hasWritten = true;
    } catch (error) {
      throw this.wrapAssetError('ERR_SECURESTORE_WRITE_FAILED', 'write', error as BusinessError);
    }
    return null;
  }

  private readAssetSync(key: string, options: Options): string | null {
    const map = this.buildReadMap(key, options);
    try {
      const rows = asset.querySync(map);
      this.hasWritten = true;
      if (rows.length === 0) {
        return null;
      }
      const data = rows[0].get(asset.Tag.SECRET) as Uint8Array | undefined;
      return decodeSecret(data);
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
        return null;
      }
      if (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR) {
        return null;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', err);
    }
  }

  private async readAssetRowAsync(
    key: string,
    options: Options,
    challenge?: Uint8Array,
    token?: Uint8Array
  ): Promise<asset.AssetMap | null> {
    const map = this.buildReadMap(key, options, challenge, token);
    try {
      const rows = await asset.query(map);
      this.hasWritten = true;
      if (rows.length === 0) {
        return null;
      }
      return rows[0];
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
        return null;
      }
      if (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR) {
        return null;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'read', err);
    }
  }

  private async queryWithAuth(key: string, options: Options): Promise<string | null> {
    let challenge: Uint8Array;
    try {
      challenge = await asset.preQuery(buildQuery(key, options));
      this.hasWritten = true;
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === asset.ErrorCode.NOT_FOUND) {
        this.hasWritten = true;
        return null;
      }
      if (!this.hasWritten && err.code === asset.ErrorCode.DATABASE_ERROR) {
        return null;
      }
      throw this.wrapAssetError('ERR_SECURESTORE_READ_FAILED', 'preQuery', err);
    }

    const handle: asset.AssetMap = new Map();
    handle.set(asset.Tag.AUTH_CHALLENGE, challenge);
    try {
      const token = await this.authenticate(challenge, options);
      if (token.byteLength === 0) {
        throw new ExpoError(
          'ERR_SECURESTORE_AUTH_FAILED',
          'Biometric authentication succeeded without returning an auth token'
        );
      }
      const row = await this.readAssetRowAsync(key, options, challenge, token);
      if (row === null) {
        return null;
      }
      const storedSnapshot = row.get(asset.Tag.DATA_LABEL_CRITICAL_1) as Uint8Array | undefined;
      if (storedSnapshot !== undefined && storedSnapshot.byteLength > 0) {
        const currentSnapshot = readEnrolledStateSnapshot(inspectBiometrics().types);
        if (currentSnapshot !== undefined && currentSnapshot.byteLength > 0 && !bytesEqual(storedSnapshot, currentSnapshot)) {
          await this.removeAssetAsync(key, options);
          return null;
        }
      }
      const data = row.get(asset.Tag.SECRET) as Uint8Array | undefined;
      return decodeSecret(data);
    } finally {
      try {
        await asset.postQuery(handle);
      } catch (_postErr) {
        // Ignore postQuery cleanup errors so primary errors are preserved.
      }
    }
  }

  private mapAuthResultError(resultCode: number): ExpoError {
    if (
      resultCode === userAuth.UserAuthResultCode.CANCELED ||
      resultCode === userAuth.UserAuthResultCode.CANCELED_FROM_WIDGET
    ) {
      return new ExpoError('ERR_SECURESTORE_AUTH_CANCELED', 'User canceled the authentication');
    }
    if (resultCode === userAuth.UserAuthResultCode.TIMEOUT) {
      return new ExpoError('ERR_SECURESTORE_AUTH_TIMEOUT', 'Biometric authentication timed out');
    }
    if (resultCode === userAuth.UserAuthResultCode.LOCKED) {
      return new ExpoError('ERR_SECURESTORE_AUTH_LOCKED', `Biometric authentication is locked (${resultCode})`);
    }
    if (resultCode === userAuth.UserAuthResultCode.PIN_EXPIRED) {
      return new ExpoError('ERR_SECURESTORE_AUTH_PIN_EXPIRED', `Device passcode has expired (${resultCode})`);
    }
    if (resultCode === userAuth.UserAuthResultCode.BUSY) {
      return new ExpoError('ERR_SECURESTORE_BUSY', 'Authentication in progress');
    }
    return new ExpoError('ERR_SECURESTORE_AUTH_FAILED', `Biometric authentication failed (${resultCode})`);
  }

  private async authenticate(challenge: Uint8Array, options: Options): Promise<Uint8Array> {
    if (this.active !== undefined) {
      throw new ExpoError('ERR_SECURESTORE_BUSY', 'Authentication in progress');
    }
    const inspection = inspectBiometrics();
    if (inspection.types.length === 0) {
      if (inspection.error !== null) {
        throw inspection.error;
      }
      throw new ExpoError('ERR_SECURESTORE_AUTH_UNAVAILABLE', 'No suitable biometric enrollment');
    }

    const params: userAuth.AuthParam = {
      challenge: challenge,
      authType: inspection.types,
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
        this.activeReject = rejectOnce;

        try {
          instance.on('result', {
            onResult: (result: userAuth.UserAuthResult) => {
              if (result.result === userAuth.UserAuthResultCode.SUCCESS) {
                resolveOnce(result.token ?? new Uint8Array(0));
              } else {
                rejectOnce(this.mapAuthResultError(result.result));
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
      if (this.active === instance) {
        this.active = undefined;
        this.activeReject = undefined;
      }
      try {
        instance.off('result');
      } catch (_err) {
        // Ignore cleanup errors if the session was already released.
      }
    }
  }
}
