import { requireNativeModule, SharedObject, UnavailabilityError } from 'expo-modules-core';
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
  getAlbumAsync(name: string): Promise<AlbumRow | null>;
  getExif(uri: string): Promise<Record<string, string>>;
  setFavorite(uri: string, value: boolean): Promise<void>;
  addAssetsToAlbumAsync(uris: string[], album: string): Promise<boolean>;
  removeAssetsFromAlbumAsync(uris: string[], album: string): Promise<boolean>;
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
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('Expected an asset ID');
  }
  static from(row: Row) {
    const asset = new this(row.id);
    asset.record = normalize(row);
    return asset;
  }
  static async create(uri: string, album?: Album) {
    const row = await native.createAssetAsync(uri);
    if (!row) throw new Error('Saved asset is not readable');
    const asset = this.from(row);
    if (album) await album.add(asset);
    return asset;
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
  async getShape() {
    const { width, height } = await this.getInfo();
    return width && height ? { width, height } : null;
  }
  async setFavorite(value: boolean) {
    if (typeof value !== 'boolean') throw new TypeError('Expected a boolean');
    await native.setFavorite(this.id, value);
    this.record = undefined;
  }
  async getExif() {
    return native.getExif(this.id);
  }
  async getLocation() {
    const data = await this.getExif();
    const latitude = coordinate(data.GPSLatitude, data.GPSLatitudeRef, 90);
    const longitude = coordinate(data.GPSLongitude, data.GPSLongitudeRef, 180);
    return latitude === null || longitude === null ? null : { latitude, longitude };
  }
  async getAlbums() {
    const matches: Album[] = [];
    for (const album of await Album.getAll()) {
      if (
        (
          await new Query()
            .album(album)
            .eq('id', this.id)
            .limit(1)
            .exeForMetadata()
        ).length
      )
        matches.push(album);
    }
    return matches;
  }
  async delete() {
    await Asset.delete([this]);
    this.record = undefined;
  }
}

// ImageKit returns decimal degrees or EXIF rational degrees/minutes/seconds.
function coordinate(value: string | undefined, ref: string | undefined, limit: number) {
  if (!value?.trim()) return null;
  const parts = value
    .trim()
    .split(/[,\s°'"′″]+/)
    .filter(Boolean)
    .map((component) => {
      if (!/^[+-]?\d+(?:\.\d+)?(?:\/\d+)?$/.test(component)) return NaN;
      const [numerator = NaN, denominator = 1] = component.split('/').map(Number);
      return numerator / denominator;
    });
  if (
    ![1, 3].includes(parts.length) ||
    parts.some((x) => !Number.isFinite(x)) ||
    parts.slice(1).some((x) => x < 0 || x >= 60)
  )
    return null;
  const [degrees = NaN, minutes = 0, seconds = 0] = parts;
  const result = Math.abs(degrees) + minutes / 60 + seconds / 3600;
  if (result > limit) return null;
  return degrees < 0 || /^(S|W)$/i.test(ref?.trim() ?? '') ? -result : result;
}

class Album extends SharedObject {
  constructor(readonly id: string) {
    super();
  }
  static async getAll() {
    return (await native.getAlbumsAsync()).map((row) => new this(row.id));
  }
  static async get(title: string) {
    const row = await native.getAlbumAsync(title);
    return row ? new this(row.id) : null;
  }
  static async create(
    _name: string,
    _assetsRefs: (Asset | string)[],
    _moveAssets?: boolean
  ): Promise<Album> {
    throw new UnavailabilityError('expo-media-library', 'Album.create');
  }
  static async delete(_albums: Album[], _deleteAssets?: boolean): Promise<void> {
    throw new UnavailabilityError('expo-media-library', 'Album.delete');
  }
  async delete(): Promise<void> {
    throw new UnavailabilityError('expo-media-library', 'Album.delete');
  }
  async getTitle() {
    const row = (await native.getAlbumsAsync()).find((row) => row.id === this.id);
    if (!row) throw new Error('Album not found');
    return row.title;
  }
  async add(assets: Asset | Asset[]) {
    await native.addAssetsToAlbumAsync(
      (Array.isArray(assets) ? assets : [assets]).map((a) => a.id),
      this.id
    );
  }
  async removeAssets(assets: Asset[]) {
    await native.removeAssetsFromAlbumAsync(
      assets.map((a) => a.id),
      this.id
    );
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
  eq(field: AssetField | 'id', value: unknown) {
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
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Invalid media limit');
    this.count = n;
    return this;
  }
  offset(n: number) {
    if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Invalid media offset');
    this.start = n;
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
    if (this.count === 0) return rows;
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
