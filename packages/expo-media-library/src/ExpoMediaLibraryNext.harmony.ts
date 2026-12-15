import { requireNativeModule, SharedObject } from 'expo-modules-core';
import type { AssetMetadata } from './types/AssetMetadata';
import type { AssetField } from './types/AssetField';
import { MediaType } from './types/MediaType';
type Row = AssetMetadata & { uri: string };
type Listing = { assets: Row[]; hasNextPage: boolean; endCursor: string };
type AlbumRow = { id: string; title: string; assetCount: number };
const native = requireNativeModule<{
  getAssetsAsync(query: { after?: string; first: number; album?: string }): Promise<Listing>;
  getAssetInfoAsync(id: string): Promise<Row | null>;
  getAlbumsAsync(): Promise<AlbumRow[]>;
  createAssetAsync(uri: string): Promise<Row>;
  deleteAssetsAsync(uris: string[]): Promise<boolean>;
}>('ExpoMediaLibraryNext');

function normalize(data: Row): Row {
  return {
    ...data,
    mediaType: String(data.mediaType) === 'photo' ? MediaType.IMAGE : data.mediaType,
  };
}
class Asset extends SharedObject {
  private record?: Row;
  constructor(readonly id: string) {
    super();
  }
  static from(row: Row) {
    const asset = new this(row.id);
    asset.record = normalize(row);
    return asset;
  }
  static async create(uri: string) {
    return this.from(await native.createAssetAsync(uri));
  }
  static async delete(assets: Asset[]) {
    await native.deleteAssetsAsync(assets.map((item) => item.id));
  }
  async getInfo() {
    const row = this.record ?? (await native.getAssetInfoAsync(this.id));
    if (!row) throw new Error('Asset not found');
    return normalize(row);
  }
  async getUri() {
    return (await this.getInfo()).uri;
  }
  async getFilename() {
    return (await this.getInfo()).filename;
  }
  async getWidth() {
    return (await this.getInfo()).width;
  }
  async getHeight() {
    return (await this.getInfo()).height;
  }
  async getMediaType() {
    return (await this.getInfo()).mediaType;
  }
  async getDuration() {
    return (await this.getInfo()).duration;
  }
  async getModificationTime() {
    return (await this.getInfo()).modificationTime;
  }
  async getCreationTime() {
    return (await this.getInfo()).creationTime;
  }
  async getFavorite() {
    return (await this.getInfo()).isFavorite;
  }
  async delete() {
    await Asset.delete([this]);
    this.record = undefined;
  }
}

class Album extends SharedObject {
  constructor(readonly id: string) {
    super();
  }
  static async getAll() {
    return (await native.getAlbumsAsync()).map((row) => new this(row.id));
  }
  static async get(title: string) {
    const row = (await native.getAlbumsAsync()).find((item) => item.title === title);
    return row ? new this(row.id) : null;
  }
  async getTitle() {
    return (await native.getAlbumsAsync()).find((row) => row.id === this.id)?.title;
  }
  async getAssets() {
    return new Query().album(this).exe();
  }
}

class Query extends SharedObject {
  private filters: ((row: Row) => boolean)[] = [];
  private start = 0;
  private count = Infinity;
  private albumId?: string;
  private sort?: { field: AssetField; ascending: boolean };
  eq(field: AssetField, value: unknown) {
    this.filters.push((row) => row[field] === value);
    return this;
  }
  within(field: AssetField, values: unknown[]) {
    this.filters.push((row) => values.includes(row[field]));
    return this;
  }
  gt(field: AssetField, n: number) {
    this.filters.push((row) => Number(row[field]) > n);
    return this;
  }
  gte(field: AssetField, n: number) {
    this.filters.push((row) => Number(row[field]) >= n);
    return this;
  }
  lt(field: AssetField, n: number) {
    this.filters.push((row) => Number(row[field]) < n);
    return this;
  }
  lte(field: AssetField, n: number) {
    this.filters.push((row) => Number(row[field]) <= n);
    return this;
  }
  limit(n: number) {
    this.count = Math.max(0, n);
    return this;
  }
  offset(n: number) {
    this.start = Math.max(0, n);
    return this;
  }
  album(album: Album) {
    this.albumId = album.id;
    return this;
  }
  orderBy(field: AssetField | { field: AssetField; ascending: boolean }) {
    this.sort = typeof field === 'string' ? { field, ascending: true } : field;
    return this;
  }
  async exeForMetadata() {
    let after = '0';
    const rows: Row[] = [];
    do {
      const page = await native.getAssetsAsync({ first: 100, after, album: this.albumId });
      for (const value of page.assets) {
        const row = normalize(value);
        if (this.filters.every((test) => test(row))) rows.push(row);
      }
      if (
        !page.hasNextPage ||
        after === page.endCursor ||
        (!this.sort && rows.length >= this.start + this.count)
      )
        break;
      after = page.endCursor;
    } while (true);
    if (this.sort) {
      const { field, ascending } = this.sort;
      rows.sort(
        (a, b) =>
          ((a[field] ?? 0) < (b[field] ?? 0) ? -1 : a[field] === b[field] ? 0 : 1) *
          (ascending ? 1 : -1)
      );
    }
    return rows.slice(this.start, this.start + this.count);
  }
  async exe() {
    return (await this.exeForMetadata()).map((row) => Asset.from(row));
  }
}
export default Object.assign(native, { Asset, Album, Query });
