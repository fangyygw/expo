import { requireNativeModule } from 'expo-modules-core';
const native = requireNativeModule('ExpoCrypto');
export default {
    randomUUID: native.randomUUID,
    digestStringAsync: native.digestStringAsync,
    getRandomValues(view) {
        const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
        for (let offset = 0; offset < bytes.length; offset += 1024) {
            bytes.set(native.getRandomValues(Math.min(bytes.length - offset, 1024)), offset);
        }
        return view;
    },
    digest(algorithm, output, input) {
        const bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
        output.set(native.digest(algorithm, Array.from(bytes)));
    },
};
//# sourceMappingURL=ExpoCrypto.harmony.js.map