declare module '@expo/log-box/diagnostics' {
  export function isEnabled(): boolean;
  export function show(message: string): void;
  export function addMessageListener(listener: (message: string) => void): { remove(): void };
}
