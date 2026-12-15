import { userAuth } from '@kit.UserAuthenticationKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface AuthOptions {
  promptMessage?: string;
  disableDeviceFallback?: boolean;
  biometricsSecurityLevel?: string;
}

function supported(type: userAuth.UserAuthType, enrolled: boolean, level: userAuth.AuthTrustLevel): boolean {
  try {
    userAuth.getAvailableStatus(type, level);
    return true;
  } catch (error) {
    return !enrolled && (error as BusinessError).code === userAuth.UserAuthResultCode.NOT_ENROLLED;
  }
}

class AuthResult {
  public success: boolean;
  public error?: string;
  constructor(reason?: string) {
    this.success = !reason;
    this.error = reason;
  }
}

function reason(code: number): string | undefined {
  switch (code) {
    case userAuth.UserAuthResultCode.SUCCESS: return undefined;
    case userAuth.UserAuthResultCode.NOT_ENROLLED: return 'not_enrolled';
    case userAuth.UserAuthResultCode.LOCKED: return 'lockout';
    case userAuth.UserAuthResultCode.CANCELED_FROM_WIDGET: return 'user_cancel';
    case userAuth.UserAuthResultCode.CANCELED: return 'app_cancel';
    case userAuth.UserAuthResultCode.TIMEOUT: return 'timeout';
    default: return 'authentication_failed';
  }
}

const FACE = userAuth.UserAuthType.FACE;
const FINGER = userAuth.UserAuthType.FINGERPRINT;
const PIN = userAuth.UserAuthType.PIN;
const NORMAL = userAuth.AuthTrustLevel.ATL1;
const STRONG = userAuth.AuthTrustLevel.ATL3;

export class LocalAuthenticationModule extends ExpoModule {
  public name: string = 'ExpoLocalAuthentication';
  private active: userAuth.UserAuthInstance | undefined = undefined;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('hasHardwareAsync', async () => supported(FACE, false, NORMAL) || supported(FINGER, false, NORMAL));
    this.methods.set('supportedAuthenticationTypesAsync', async () => {
      const types: number[] = [];
      if (supported(FINGER, false, NORMAL)) types.push(1);
      if (supported(FACE, false, NORMAL)) types.push(2);
      return types;
    });
    this.methods.set('isEnrolledAsync', async () => supported(FACE, true, NORMAL) || supported(FINGER, true, NORMAL));
    this.methods.set('getEnrolledLevelAsync', async () => {
      if (supported(FACE, true, STRONG) || supported(FINGER, true, STRONG)) return 3;
      if (supported(FACE, true, NORMAL) || supported(FINGER, true, NORMAL)) return 2;
      return supported(PIN, true, NORMAL) ? 1 : 0;
    });
    this.methods.set('authenticateAsync', (args: Object[]) => this.authenticate(args[0] as AuthOptions));
    this.methods.set('cancelAuthenticate', async (): Promise<null> => {
      this.active?.cancel();
      return null;
    });
  }

  private async authenticate(input: AuthOptions): Promise<AuthResult> {
    if (this.active) return new AuthResult('app_cancel');
    const level = input.biometricsSecurityLevel === 'strong' ? STRONG : NORMAL;
    const types: userAuth.UserAuthType[] = [FACE, FINGER];
    if (!input.disableDeviceFallback) types.push(PIN);
    const available = types.filter((type: userAuth.UserAuthType) => supported(type, true, level));
    if (!available.length) return new AuthResult('not_enrolled');
    const params: userAuth.AuthParam = {
      challenge: cryptoFramework.createRandom().generateRandomSync(32).data,
      authType: available,
      authTrustLevel: level
    };
    const widget: userAuth.WidgetParam = { title: input.promptMessage ?? '身份验证' };
    const session = userAuth.getUserAuthInstance(params, widget);
    this.active = session;
    try {
      return await new Promise<AuthResult>((resolve) => {
        session.on('result', { onResult: (result: userAuth.UserAuthResult) => {
          resolve(new AuthResult(reason(result.result)));
        } });
        session.start();
      });
    } finally {
      this.active = undefined;
      session.off('result');
    }
  }

  public override destroy(): void {
    this.active?.cancel();
  }
}
