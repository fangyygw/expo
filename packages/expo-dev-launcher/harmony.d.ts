declare module 'expo-dev-launcher' {
  /** Whether this running host was built with the development launcher. */
  export function isAvailable(): boolean;
  /** Open a Metro bundle on a developer-selected server. */
  export function loadApp(url: string): Promise<void>;
  export function getRecentApps(): Promise<string[]>;
}
