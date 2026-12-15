import inquirer from 'inquirer';

import logger from './Logger';

/**
 * Returns true if the error is an npm OTP failure (expired/invalid/missing code).
 */
export function isOtpError(error: unknown): boolean {
  const message = String((error as any)?.stderr ?? (error as any)?.message ?? '');
  return /EOTP|one-time pass/i.test(message);
}

/**
 * Prompts the user to enter an npm OTP code.
 */
export async function promptOtp(): Promise<string> {
  const { otp } = await inquirer.prompt([
    {
      type: 'password',
      name: 'otp',
      message: 'Enter npm OTP code:',
    },
  ]);
  return otp.trim();
}

/**
 * npm handles passkeys and authenticator prompts in the terminal by default.
 * Only repeat our manual prompt when an OTP was supplied explicitly.
 */
export async function withOtpRetry(fn: () => Promise<void>): Promise<void> {
  while (true) {
    try {
      await fn();
      return;
    } catch (error) {
      if (isOtpError(error) && process.env.NPM_OTP && process.stdin.isTTY && process.stdout.isTTY) {
        logger.warn('    ⚠️  OTP expired or invalid, requesting a new code...');
        process.env.NPM_OTP = await promptOtp();
      } else {
        throw error;
      }
    }
  }
}
