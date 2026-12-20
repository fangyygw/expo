declare const _default: {
    randomUUID: () => string;
    digestStringAsync: (algorithm: string, data: string, options: object) => Promise<string>;
    getRandomValues<T extends ArrayBufferView>(view: T): T;
    digest(algorithm: string, output: Uint8Array, input: ArrayBufferView): void;
};
export default _default;
//# sourceMappingURL=ExpoCrypto.harmony.d.ts.map