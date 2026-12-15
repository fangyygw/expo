export function normalizeScheme(value: unknown): string;
export function getSchemes(manifest: unknown, abilityName?: string): string[];
export function addScheme(manifest: unknown, scheme: string, abilityName?: string): boolean;
export function removeScheme(manifest: unknown, scheme: string, abilityName?: string): boolean;
export function expoSchemes(exp: unknown): string[];
export function schemeStatus(
  manifest: unknown,
  scheme: string,
  abilityName?: string
): 'absent' | 'registered' | 'restricted' | 'web';
