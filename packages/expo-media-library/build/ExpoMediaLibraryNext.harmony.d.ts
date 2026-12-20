import { SharedObject } from 'expo-modules-core';
import type { AssetField } from './types/AssetField';
import type { AssetInfo } from './types/AssetInfo';
import type { AssetMetadata } from './types/AssetMetadata';
import { MediaType } from './types/MediaType';
import type { SortDescriptor } from './types/SortDescriptor';
type Row = AssetInfo;
type Listing = {
    assets: Row[];
    hasNextPage: boolean;
    endCursor: string;
};
type AlbumRow = {
    id: string;
    title: string;
    assetCount: number;
};
declare class Asset extends SharedObject {
    readonly id: string;
    private record?;
    constructor(id: string);
    static from(row: Row): Asset;
    static create(uri: string, album?: Album): Promise<Asset>;
    static delete(assets: Asset[]): Promise<void>;
    getInfo(): Promise<AssetInfo>;
    getUri(): Promise<string>;
    getFilename(): Promise<string>;
    getWidth(): Promise<number>;
    getHeight(): Promise<number>;
    getMediaType(): Promise<MediaType>;
    getDuration(): Promise<number | null>;
    getModificationTime(): Promise<number | null>;
    getCreationTime(): Promise<number | null>;
    getFavorite(): Promise<boolean>;
    getShape(): Promise<{
        width: number;
        height: number;
    } | null>;
    setFavorite(value: boolean): Promise<void>;
    getExif(): Promise<Record<string, string>>;
    getLocation(): Promise<{
        latitude: number;
        longitude: number;
    } | null>;
    getAlbums(): Promise<Album[]>;
    delete(): Promise<void>;
}
declare class Album extends SharedObject {
    readonly id: string;
    constructor(id: string);
    static getAll(): Promise<Album[]>;
    static get(title: string): Promise<Album | null>;
    static create(_name: string, _assetsRefs: (Asset | string)[], _moveAssets?: boolean): Promise<Album>;
    static delete(_albums: Album[], _deleteAssets?: boolean): Promise<void>;
    delete(): Promise<void>;
    getTitle(): Promise<string>;
    add(assets: Asset | Asset[]): Promise<void>;
    removeAssets(assets: Asset[]): Promise<void>;
    getAssets(): Promise<Asset[]>;
}
declare class Query extends SharedObject {
    private filters;
    private start;
    private count;
    private albumId?;
    private sorts;
    eq(field: AssetField | 'id', value: unknown): this;
    within(field: AssetField, values: unknown[]): this;
    gt(field: AssetField, n: number): this;
    gte(field: AssetField, n: number): this;
    lt(field: AssetField, n: number): this;
    lte(field: AssetField, n: number): this;
    limit(n: number): this;
    offset(n: number): this;
    album(album: Album): this;
    orderBy(sortDescriptor: AssetField | SortDescriptor): this;
    private fetchRows;
    exeForMetadata(): Promise<AssetMetadata[]>;
    exe(): Promise<Asset[]>;
}
declare const _default: {
    getAssetsAsync(query: {
        after?: string;
        first: number;
        album?: string;
    }): Promise<Listing>;
    getAssetInfoAsync(id: string): Promise<Row | null>;
    getAlbumsAsync(): Promise<AlbumRow[]>;
    getAlbumAsync(name: string): Promise<AlbumRow | null>;
    getExif(uri: string): Promise<Record<string, string>>;
    setFavorite(uri: string, value: boolean): Promise<void>;
    addAssetsToAlbumAsync(uris: string[], album: string): Promise<boolean>;
    removeAssetsFromAlbumAsync(uris: string[], album: string): Promise<boolean>;
    createAssetAsync(uri: string): Promise<Row>;
    deleteAssetsAsync(uris: string[]): Promise<boolean>;
} & {
    Asset: typeof Asset;
    Album: typeof Album;
    Query: typeof Query;
};
export default _default;
//# sourceMappingURL=ExpoMediaLibraryNext.harmony.d.ts.map