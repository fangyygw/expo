import { requireNativeModule, SharedObject, UnavailabilityError } from 'expo-modules-core';
import { MediaType } from './types/MediaType';
const native = requireNativeModule('ExpoMediaLibraryNext');
function normalize(data) {
    const mediaType = String(data.mediaType) === 'photo' ? MediaType.IMAGE : data.mediaType;
    const duration = mediaType === MediaType.IMAGE
        ? null
        : typeof data.duration === 'number' && Number.isFinite(data.duration) && data.duration > 0
            ? data.duration
            : null;
    const creationTime = typeof data.creationTime === 'number' && Number.isFinite(data.creationTime) && data.creationTime > 0
        ? data.creationTime
        : null;
    const modificationTime = typeof data.modificationTime === 'number' &&
        Number.isFinite(data.modificationTime) &&
        data.modificationTime > 0
        ? data.modificationTime
        : null;
    return {
        id: data.id,
        uri: data.uri,
        filename: data.filename,
        mediaType,
        width: typeof data.width === 'number' && Number.isFinite(data.width) ? data.width : 0,
        height: typeof data.height === 'number' && Number.isFinite(data.height) ? data.height : 0,
        duration,
        creationTime,
        modificationTime,
        isFavorite: Boolean(data.isFavorite),
    };
}
function toMetadata(row) {
    return {
        id: row.id,
        filename: row.filename ?? null,
        mediaType: row.mediaType,
        width: row.width ?? null,
        height: row.height ?? null,
        duration: row.duration,
        creationTime: row.creationTime,
        modificationTime: row.modificationTime,
        isFavorite: row.isFavorite,
    };
}
class Asset extends SharedObject {
    id;
    record;
    constructor(id) {
        super();
        this.id = id;
        if (typeof id !== 'string' || !id.trim())
            throw new TypeError('Expected an asset ID');
    }
    static from(row) {
        const asset = new this(row.id);
        asset.record = normalize(row);
        return asset;
    }
    static async create(uri, album) {
        const row = await native.createAssetAsync(uri);
        if (!row)
            throw new Error('Saved asset is not readable');
        const asset = this.from(row);
        if (album)
            await album.add(asset);
        return asset;
    }
    static async delete(assets) {
        await native.deleteAssetsAsync(assets.map((item) => item.id));
        for (const item of assets) {
            item.record = undefined;
        }
    }
    async getInfo() {
        if (this.record) {
            return { ...this.record };
        }
        const row = await native.getAssetInfoAsync(this.id);
        if (!row)
            throw new Error('Asset not found');
        this.record = normalize(row);
        return { ...this.record };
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
    async setFavorite(value) {
        if (typeof value !== 'boolean')
            throw new TypeError('Expected a boolean');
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
        await this.getInfo();
        const matches = [];
        for (const album of await Album.getAll()) {
            if ((await new Query()
                .album(album)
                .eq('id', this.id)
                .limit(1)
                .exeForMetadata()).length)
                matches.push(album);
        }
        return matches;
    }
    async delete() {
        await Asset.delete([this]);
    }
}
// ImageKit returns decimal degrees or EXIF rational degrees/minutes/seconds.
function coordinate(value, ref, limit) {
    if (!value?.trim())
        return null;
    const parts = value
        .trim()
        .split(/[,\s°'"′″]+/)
        .filter(Boolean)
        .map((component) => {
        if (!/^[+-]?\d+(?:\.\d+)?(?:\/\d+)?$/.test(component))
            return NaN;
        const [numerator = NaN, denominator = 1] = component.split('/').map(Number);
        return numerator / denominator;
    });
    if (![1, 3].includes(parts.length) ||
        parts.some((x) => !Number.isFinite(x)) ||
        parts.slice(1).some((x) => x < 0 || x >= 60))
        return null;
    const [degrees = NaN, minutes = 0, seconds = 0] = parts;
    const result = Math.abs(degrees) + minutes / 60 + seconds / 3600;
    if (result > limit)
        return null;
    return degrees < 0 || /^(S|W)$/i.test(ref?.trim() ?? '') ? -result : result;
}
class Album extends SharedObject {
    id;
    constructor(id) {
        super();
        this.id = id;
        if (typeof id !== 'string' || !id.trim())
            throw new TypeError('Expected an album ID');
    }
    static async getAll() {
        return (await native.getAlbumsAsync()).map((row) => new this(row.id));
    }
    static async get(title) {
        const row = await native.getAlbumAsync(title);
        return row ? new this(row.id) : null;
    }
    static async create(_name, _assetsRefs, _moveAssets) {
        throw new UnavailabilityError('expo-media-library', 'Album.create');
    }
    static async delete(_albums, _deleteAssets) {
        throw new UnavailabilityError('expo-media-library', 'Album.delete');
    }
    async delete() {
        throw new UnavailabilityError('expo-media-library', 'Album.delete');
    }
    async getTitle() {
        const row = (await native.getAlbumsAsync()).find((row) => row.id === this.id);
        if (!row)
            throw new Error('Album not found');
        return row.title;
    }
    async add(assets) {
        await native.addAssetsToAlbumAsync((Array.isArray(assets) ? assets : [assets]).map((a) => a.id), this.id);
    }
    async removeAssets(assets) {
        await native.removeAssetsFromAlbumAsync(assets.map((a) => a.id), this.id);
    }
    async getAssets() {
        return new Query().album(this).exe();
    }
}
class Query extends SharedObject {
    filters = [];
    start = 0;
    count = Infinity;
    albumId;
    sorts = [];
    eq(field, value) {
        this.filters.push((row) => row[field] === value);
        return this;
    }
    within(field, values) {
        this.filters.push((row) => values.includes(row[field]));
        return this;
    }
    gt(field, n) {
        this.filters.push((row) => row[field] != null && Number(row[field]) > n);
        return this;
    }
    gte(field, n) {
        this.filters.push((row) => row[field] != null && Number(row[field]) >= n);
        return this;
    }
    lt(field, n) {
        this.filters.push((row) => row[field] != null && Number(row[field]) < n);
        return this;
    }
    lte(field, n) {
        this.filters.push((row) => row[field] != null && Number(row[field]) <= n);
        return this;
    }
    limit(n) {
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid media limit');
        this.count = n;
        return this;
    }
    offset(n) {
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid media offset');
        this.start = n;
        return this;
    }
    album(album) {
        this.albumId = album.id;
        return this;
    }
    orderBy(sortDescriptor) {
        if (typeof sortDescriptor === 'string') {
            this.sorts.push({ key: sortDescriptor, ascending: true });
        }
        else {
            this.sorts.push({
                key: sortDescriptor.key,
                ascending: sortDescriptor.ascending ?? true,
            });
        }
        return this;
    }
    async fetchRows() {
        let after = '0';
        const rows = [];
        if (this.count === 0)
            return rows;
        do {
            const page = await native.getAssetsAsync({ first: 100, after, album: this.albumId });
            for (const value of page.assets) {
                const row = normalize(value);
                if (this.filters.every((test) => test(row)))
                    rows.push(row);
            }
            if (!page.hasNextPage ||
                after === page.endCursor ||
                (this.sorts.length === 0 && rows.length >= this.start + this.count))
                break;
            after = page.endCursor;
        } while (true);
        if (this.sorts.length > 0) {
            rows.sort((a, b) => {
                for (const { key, ascending } of this.sorts) {
                    const av = a[key];
                    const bv = b[key];
                    if (av === bv)
                        continue;
                    const aVal = av ?? -Infinity;
                    const bVal = bv ?? -Infinity;
                    if (aVal < bVal)
                        return ascending ? -1 : 1;
                    if (aVal > bVal)
                        return ascending ? 1 : -1;
                }
                return 0;
            });
        }
        return rows.slice(this.start, this.start + this.count);
    }
    async exeForMetadata() {
        return (await this.fetchRows()).map(toMetadata);
    }
    async exe() {
        return (await this.fetchRows()).map((row) => Asset.from(row));
    }
}
export default Object.assign(native, { Asset, Album, Query });
//# sourceMappingURL=ExpoMediaLibraryNext.harmony.js.map