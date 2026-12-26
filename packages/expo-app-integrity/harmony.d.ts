import '@expo/app-integrity';
declare module '@expo/app-integrity' {
  export function checkSystemIntegrityAsync(nonce: string): Promise<string>;
}
