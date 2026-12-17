export type PublicItem = {
  id: string;
  entry: string;
  key: string;
  group: number;
  kind:
    | 'component'
    | 'class'
    | 'enum'
    | 'hook'
    | 'method'
    | 'static'
    | 'call'
    | 'field'
    | 'event'
    | 'property'
    | 'value'
    | 'prop';
  sig?: string;
  args?: string[];
  min?: number;
  options?: (string | number)[];
  deprecated?: boolean;
};
export type Report = (message: string) => void;
export type Cleanup = () => unknown;
export type LabContext = { report: Report; dispose: (fn: Cleanup) => void; active: () => boolean };
export type RunResult = { message: string; checked?: boolean; previewUris?: string[] };
export function apiName(item: PublicItem) {
  return item.key.replace('#', '.').replace('@', ' · ');
}
export const feature = (item: PublicItem) => item.key.split(/[.#@]/).pop()!;
export const assertResult: (ok: unknown, message: string) => asserts ok = (ok, message) => {
  if (!ok) throw new Error(message);
};
