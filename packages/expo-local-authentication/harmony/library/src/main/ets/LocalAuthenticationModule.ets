import { userAuth } from '@kit.UserAuthenticationKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

interface AuthOptions {
  promptMessage?: string;
  cancelLabel?: string;
  disableDeviceFallback?: boolean;
  biometricsSecurityLevel?: string;
}

const FACE = userAuth.UserAuthType.FACE;
const FINGER = userAuth.UserAuthType.FINGERPRINT;
const PIN = userAuth.UserAuthType.PIN;
const NORMAL = userAuth.AuthTrustLevel.ATL1;
const STRONG = userAuth.AuthTrustLevel.ATL3;
const MAX_TITLE_LENGTH = 500;
const PERMISSION_DENIED_CODE = 201;
const INVALID_PARAM_CODE = 401;
const USER_AUTH_INVALID_PARAM_CODE = 12500008;

function isSupported(type: userAuth.UserAuthType, enrolled: boolean, level: userAuth.AuthTrustLevel): boolean {
  try {
    userAuth.getAvailableStatus(type, level);
    return true;
  } catch (error) {
    const code = (error as BusinessError).code;
    if (code === userAuth.UserAuthResultCode.LOCKED) {
      return true;
    }
    return !enrolled && (
      code === userAuth.UserAuthResultCode.NOT_ENROLLED ||
      code === userAuth.UserAuthResultCode.PIN_EXPIRED
    );
  }
}

function resolveUnavailableReason(types: userAuth.UserAuthType[], level: userAuth.AuthTrustLevel): string {
  let hasNotEnrolled = false;
  let hasPinExpired = false;
  for (let i = 0; i < types.length; i++) {
    try {
      userAuth.getAvailableStatus(types[i], level);
    } catch (error) {
      const code = (error as BusinessError).code;
      if (code === userAuth.UserAuthResultCode.NOT_ENROLLED) {
        hasNotEnrolled = true;
      } else if (code === userAuth.UserAuthResultCode.PIN_EXPIRED) {
        hasPinExpired = true;
      }
    }
  }
  if (hasNotEnrolled) {
    return 'not_enrolled';
  }
  if (hasPinExpired) {
    return 'passcode_not_set';
  }
  return 'not_available';
}

class AuthResult {
  public success: boolean;
  public error?: string;

  constructor(reason?: string) {
    this.success = reason === undefined;
    if (reason !== undefined) {
      this.error = reason;
    }
  }
}

function mapResultCode(code: number, canceledByApp: boolean): string | undefined {
  switch (code) {
    case userAuth.UserAuthResultCode.SUCCESS:
      return undefined;
    case userAuth.UserAuthResultCode.NOT_ENROLLED:
      return 'not_enrolled';
    case userAuth.UserAuthResultCode.LOCKED:
      return 'lockout';
    case userAuth.UserAuthResultCode.CANCELED:
      return canceledByApp ? 'app_cancel' : 'user_cancel';
    case userAuth.UserAuthResultCode.CANCELED_FROM_WIDGET:
      return 'user_fallback';
    case userAuth.UserAuthResultCode.TIMEOUT:
      return 'timeout';
    case userAuth.UserAuthResultCode.TYPE_NOT_SUPPORT:
    case userAuth.UserAuthResultCode.TRUST_LEVEL_NOT_SUPPORT:
    case PERMISSION_DENIED_CODE:
      return 'not_available';
    case userAuth.UserAuthResultCode.BUSY:
      return 'unable_to_process';
    case userAuth.UserAuthResultCode.PIN_EXPIRED:
      return 'passcode_not_set';
    case INVALID_PARAM_CODE:
    case USER_AUTH_INVALID_PARAM_CODE:
    case userAuth.UserAuthResultCode.GENERAL_ERROR:
      return 'unknown';
    case userAuth.UserAuthResultCode.FAIL:
    default:
      return 'authentication_failed';
  }
}

function createChallenge(): Uint8Array {
  try {
    return cryptoFramework.createRandom().generateRandomSync(32).data;
  } catch (_err) {
    return new Uint8Array(0);
  }
}

function resolveTitle(promptMessage?: string): string {
  const trimmed = (promptMessage ?? '').trim();
  if (trimmed.length === 0) {
    return '身份验证';
  }
  return trimmed.length > MAX_TITLE_LENGTH ? trimmed.slice(0, MAX_TITLE_LENGTH) : trimmed;
}

export class LocalAuthenticationModule extends Module {
  private active: userAuth.UserAuthInstance | undefined = undefined;
  private activeFinish: ((result: AuthResult) => void) | undefined = undefined;
  private canceledByApp: boolean = false;

  private finishActive(reason: string): void {
    const session = this.active;
    const finish = this.activeFinish;
    this.active = undefined;
    this.activeFinish = undefined;
    this.canceledByApp = true;
    if (session !== undefined) {
      try {
        session.off('result');
      } catch (_err) {
        // Ignore cleanup errors if the session was already released.
      }
      try {
        session.cancel();
      } catch (_err) {
        // Ignore if the authentication session already finished.
      }
    }
    if (finish !== undefined) {
      finish(new AuthResult(reason));
    }
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLocalAuthentication');
      AsyncFunction('hasHardwareAsync', async () => {
        return isSupported(FACE, false, NORMAL) || isSupported(FINGER, false, NORMAL);
      });
      AsyncFunction('supportedAuthenticationTypesAsync', async () => {
        const types: number[] = [];
        if (isSupported(FINGER, false, NORMAL)) {
          types.push(1);
        }
        if (isSupported(FACE, false, NORMAL)) {
          types.push(2);
        }
        return types;
      });
      AsyncFunction('isEnrolledAsync', async () => {
        return isSupported(FACE, true, NORMAL) || isSupported(FINGER, true, NORMAL);
      });
      AsyncFunction('getEnrolledLevelAsync', async () => {
        if (isSupported(FACE, true, STRONG) || isSupported(FINGER, true, STRONG)) {
          return 3;
        }
        if (isSupported(FACE, true, NORMAL) || isSupported(FINGER, true, NORMAL)) {
          return 2;
        }
        return isSupported(PIN, true, NORMAL) ? 1 : 0;
      });
      AsyncFunction('authenticateAsync', (args: Object[]) => {
        const input = args.length > 0 ? (args[0] as AuthOptions | undefined) : undefined;
        return this.authenticate(input);
      });
      AsyncFunction('cancelAuthenticate', async (): Promise<null> => {
        this.finishActive('app_cancel');
        return null;
      });
      OnDestroy(() => {
        this.finishActive('app_cancel');
      });
    });
  }

  private async authenticate(input?: AuthOptions): Promise<AuthResult> {
    if (this.active !== undefined) {
      return new AuthResult('app_cancel');
    }
    const biometricLevel = input?.biometricsSecurityLevel === 'strong' ? STRONG : NORMAL;
    const biometricTypes: userAuth.UserAuthType[] = [FACE, FINGER];
    const availableBiometrics = biometricTypes.filter(
      (type: userAuth.UserAuthType) => isSupported(type, true, biometricLevel)
    );
    const allowFallback = !input?.disableDeviceFallback;
    const available: userAuth.UserAuthType[] = [];
    let effectiveLevel: userAuth.AuthTrustLevel = biometricLevel;

    if (availableBiometrics.length > 0) {
      for (let i = 0; i < availableBiometrics.length; i++) {
        available.push(availableBiometrics[i]);
      }
      if (allowFallback && isSupported(PIN, true, biometricLevel)) {
        available.push(PIN);
      }
    } else if (allowFallback) {
      if (isSupported(PIN, true, biometricLevel)) {
        available.push(PIN);
      } else if (biometricLevel === STRONG && isSupported(PIN, true, NORMAL)) {
        available.push(PIN);
        effectiveLevel = NORMAL;
      }
    }

    if (available.length === 0) {
      const checkedTypes: userAuth.UserAuthType[] = allowFallback ? [FACE, FINGER, PIN] : [FACE, FINGER];
      return new AuthResult(resolveUnavailableReason(checkedTypes, biometricLevel));
    }

    const params: userAuth.AuthParam = {
      challenge: createChallenge(),
      authType: available,
      authTrustLevel: effectiveLevel,
    };
    const widget: userAuth.WidgetParam = {
      title: resolveTitle(input?.promptMessage),
    };

    let session: userAuth.UserAuthInstance;
    try {
      session = userAuth.getUserAuthInstance(params, widget);
    } catch (error) {
      return new AuthResult(mapResultCode((error as BusinessError).code, false));
    }

    this.active = session;
    this.canceledByApp = false;
    try {
      return await new Promise<AuthResult>((resolve) => {
        let settled = false;
        const finish = (result: AuthResult): void => {
          if (!settled) {
            settled = true;
            if (this.active === session) {
              this.active = undefined;
              this.activeFinish = undefined;
              this.canceledByApp = false;
            }
            try {
              session.off('result');
            } catch (_err) {
              // Ignore cleanup errors if the session was already released.
            }
            resolve(result);
          }
        };

        this.activeFinish = finish;
        try {
          session.on('result', {
            onResult: (result: userAuth.UserAuthResult) => {
              finish(new AuthResult(mapResultCode(result.result, this.canceledByApp)));
            },
          });
          session.start();
        } catch (error) {
          finish(new AuthResult(mapResultCode((error as BusinessError).code, this.canceledByApp)));
        }
      });
    } finally {
      if (this.active === session) {
        this.active = undefined;
        this.activeFinish = undefined;
        this.canceledByApp = false;
      }
    }
  }
}
