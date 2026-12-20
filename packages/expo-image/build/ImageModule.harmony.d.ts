import { SharedRef } from 'expo-modules-core';
import type { ImageSource, ImageLoadOptions, ImageRef, ImageCacheConfig } from './Image.types';
type Handle = {
    id: number;
    width: number;
    height: number;
    mediaType?: string | null;
    isAnimated?: boolean;
};
declare const Base: new (id: number) => InstanceType<typeof SharedRef>;
declare class ImageHandle extends Base {
    nativeRefType: string;
    width: number;
    height: number;
    scale: number;
    mediaType: string | null;
    isAnimated: boolean;
    constructor(handle: Handle);
}
export declare function inferMediaType(uri?: string): string | null;
export declare function displayUri(ref: object | number): Promise<string>;
export declare function hashUri(source: ImageSource): string | undefined;
declare function loadAsync(source: ImageSource, options?: ImageLoadOptions): Promise<ImageHandle>;
export declare function resolveCachedImage(source: ImageSource, policy: string): Promise<{
    uri: string;
    cacheType: "memory";
} | {
    uri: string;
    cacheType: "disk";
} | undefined>;
export declare function cacheImage(source: ImageSource, policy: string): Promise<void>;
declare const _default: {
    Image: typeof ImageHandle;
    loadAsync: typeof loadAsync;
    prefetch(urls: string[], policy?: string, headers?: Record<string, string>): Promise<boolean>;
    clearDiskCache: () => Promise<boolean>;
    clearMemoryCache(): Promise<boolean>;
    getCachePathAsync: (key: string) => Promise<string | null>;
    writeToCacheAsync(input: string | ImageRef, key: string): Promise<void>;
    readFromCacheAsync(key: string): Promise<ImageHandle | null>;
    configureCache(config: ImageCacheConfig): void;
    generateBlurhashAsync(input: string | ImageRef, components?: [number, number] | {
        width: number;
        height: number;
    }): Promise<string>;
    generateThumbhashAsync(input: string | ImageRef): Promise<string>;
};
export default _default;
//# sourceMappingURL=ImageModule.harmony.d.ts.map