import type { ImageCacheConfig } from '../Image.types';
export declare class ImageMemoryCache {
    private items;
    private maxCost;
    private maxCount;
    private cost;
    configure({ maxMemoryCost, maxMemoryCount }: ImageCacheConfig): void;
    get(key: string): string | undefined;
    delete(key: string): void;
    put(key: string, uri: string, width: number, height: number): void;
    private trim;
    clear(): void;
}
//# sourceMappingURL=harmonyCache.d.ts.map