declare module 'expo-network-addons/src/index.harmony' {
  export type EncodingInfo = {
    status: number;
    encoding: string;
    size: number;
  };
  export function inspectEncodingAsync(url: string): Promise<EncodingInfo>;
  const _default: {
    inspectEncodingAsync: typeof inspectEncodingAsync;
  };
  export default _default;
}
