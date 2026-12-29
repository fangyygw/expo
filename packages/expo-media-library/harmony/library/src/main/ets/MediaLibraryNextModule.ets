import {
  AsyncFunction,
  Class,
  Constructor,
  Events,
  ExpoError,
  Function,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
  Property,
  SharedObject,
  StaticAsyncFunction,
} from '@expo-rnoh/expo-modules-core';
import {
  AlbumRecord,
  AssetData,
  LocationData,
  MediaLibraryModule,
  Options,
  parseCoordinate,
} from './MediaLibraryModule';

export interface NextAssetInfo {
  id: string;
  uri: string;
  filename: string;
  mediaType: string;
  width: number;
  height: number;
  duration: number | null;
  creationTime: number | null;
  modificationTime: number | null;
  isFavorite: boolean;
}

export interface AssetMetadataRecord {
  id: string;
  filename: string | null;
  mediaType: string;
  width: number | null;
  height: number | null;
  duration: number | null;
  creationTime: number | null;
  modificationTime: number | null;
  isFavorite: boolean;
}

export interface ShapeRecord {
  width: number;
  height: number;
}

interface SortDescriptorInput {
  key: string;
  ascending?: boolean;
}

interface QueryFilter {
  op: string;
  field: string;
  value?: Object | null;
  values?: Object[];
  num?: number;
}

interface QuerySort {
  key: string;
  ascending: boolean;
}

function normalizeNextAsset(data: AssetData): NextAssetInfo {
  const mediaType = data.mediaType === 'photo' ? 'image' : data.mediaType;
  const duration = mediaType === 'image'
    ? null
    : (typeof data.duration === 'number' && Number.isFinite(data.duration) && data.duration > 0
      ? data.duration
      : null);
  const creationTime = typeof data.creationTime === 'number' && Number.isFinite(data.creationTime) && data.creationTime > 0
    ? data.creationTime
    : null;
  const modificationTime =
    typeof data.modificationTime === 'number' &&
    Number.isFinite(data.modificationTime) &&
    data.modificationTime > 0
      ? data.modificationTime
      : null;
  const width = typeof data.width === 'number' && Number.isFinite(data.width) ? data.width : 0;
  const height = typeof data.height === 'number' && Number.isFinite(data.height) ? data.height : 0;
  const info: NextAssetInfo = {
    id: data.id,
    uri: data.uri,
    filename: data.filename,
    mediaType: mediaType,
    width: width,
    height: height,
    duration: duration,
    creationTime: creationTime,
    modificationTime: modificationTime,
    isFavorite: Boolean(data.isFavorite),
  };
  return info;
}

function copyAssetInfo(info: NextAssetInfo): NextAssetInfo {
  const copy: NextAssetInfo = {
    id: info.id,
    uri: info.uri,
    filename: info.filename,
    mediaType: info.mediaType,
    width: info.width,
    height: info.height,
    duration: info.duration,
    creationTime: info.creationTime,
    modificationTime: info.modificationTime,
    isFavorite: info.isFavorite,
  };
  return copy;
}

function toAssetMetadata(row: NextAssetInfo): AssetMetadataRecord {
  const meta: AssetMetadataRecord = {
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
  return meta;
}

function getFieldValue(row: NextAssetInfo, field: string): Object | null {
  if (field === 'id') {
    return row.id;
  }
  if (field === 'uri') {
    return row.uri;
  }
  if (field === 'filename') {
    return row.filename;
  }
  if (field === 'mediaType') {
    return row.mediaType;
  }
  if (field === 'width') {
    return row.width;
  }
  if (field === 'height') {
    return row.height;
  }
  if (field === 'duration') {
    return row.duration;
  }
  if (field === 'creationTime') {
    return row.creationTime;
  }
  if (field === 'modificationTime') {
    return row.modificationTime;
  }
  if (field === 'isFavorite') {
    return row.isFavorite;
  }
  return null;
}

function matchesFilter(row: NextAssetInfo, filter: QueryFilter): boolean {
  const fieldValue = getFieldValue(row, filter.field);
  if (filter.op === 'eq') {
    return fieldValue === (filter.value ?? null);
  }
  if (filter.op === 'within') {
    const values = filter.values ?? [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] === fieldValue) {
        return true;
      }
    }
    return false;
  }
  if (fieldValue === null || fieldValue === undefined) {
    return false;
  }
  const actual = Number(fieldValue);
  const target = filter.num ?? 0;
  if (filter.op === 'gt') {
    return actual > target;
  }
  if (filter.op === 'gte') {
    return actual >= target;
  }
  if (filter.op === 'lt') {
    return actual < target;
  }
  if (filter.op === 'lte') {
    return actual <= target;
  }
  return true;
}

function matchesAllFilters(row: NextAssetInfo, filters: QueryFilter[]): boolean {
  for (let i = 0; i < filters.length; i++) {
    if (!matchesFilter(row, filters[i])) {
      return false;
    }
  }
  return true;
}

function compareRows(a: NextAssetInfo, b: NextAssetInfo, sorts: QuerySort[]): number {
  for (let i = 0; i < sorts.length; i++) {
    const sort = sorts[i];
    const av = getFieldValue(a, sort.key);
    const bv = getFieldValue(b, sort.key);
    if (av === bv) {
      continue;
    }
    if (typeof av === 'string' && typeof bv === 'string') {
      if (av < bv) {
        return sort.ascending ? -1 : 1;
      }
      return sort.ascending ? 1 : -1;
    }
    const aNum = av !== null ? Number(av) : Number.NEGATIVE_INFINITY;
    const bNum = bv !== null ? Number(bv) : Number.NEGATIVE_INFINITY;
    if (aNum === bNum) {
      continue;
    }
    if (aNum < bNum) {
      return sort.ascending ? -1 : 1;
    }
    return sort.ascending ? 1 : -1;
  }
  return 0;
}

export class ExpoAssetObject extends SharedObject {
  public readonly id: string;
  public record: NextAssetInfo | null = null;

  constructor(id: string) {
    super();
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected an asset ID');
    }
    this.__expo_module_name__ = 'ExpoMediaLibraryNext';
    this.__expo_class_name__ = 'Asset';
    this.id = id;
  }

  public static fromData(data: AssetData): ExpoAssetObject {
    const asset = new ExpoAssetObject(data.id);
    asset.record = normalizeNextAsset(data);
    return asset;
  }

  public static fromInfo(info: NextAssetInfo): ExpoAssetObject {
    const asset = new ExpoAssetObject(info.id);
    asset.record = copyAssetInfo(info);
    return asset;
  }
}

export class ExpoAlbumObject extends SharedObject {
  public readonly id: string;

  constructor(id: string) {
    super();
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected an album ID');
    }
    this.__expo_module_name__ = 'ExpoMediaLibraryNext';
    this.__expo_class_name__ = 'Album';
    this.id = id;
  }
}

export class ExpoQueryObject extends SharedObject {
  public filters: QueryFilter[] = [];
  public start: number = 0;
  public count: number = -1;
  public albumId: string | undefined = undefined;
  public sorts: QuerySort[] = [];

  constructor() {
    super();
    this.__expo_module_name__ = 'ExpoMediaLibraryNext';
    this.__expo_class_name__ = 'Query';
  }
}

export class MediaLibraryNextModule extends MediaLibraryModule {
  protected override moduleName(): string {
    return 'ExpoMediaLibraryNext';
  }

  protected override isNextModule(): boolean {
    return true;
  }

  private async loadAssetInfo(asset: ExpoAssetObject): Promise<NextAssetInfo> {
    const page = await this.query({ first: 1 }, asset.id);
    if (page.assets.length === 0) {
      asset.record = null;
      throw new ExpoError('ERR_ASSET_NOT_FOUND', 'Asset not found');
    }
    const normalized = normalizeNextAsset(page.assets[0]);
    asset.record = normalized;
    return copyAssetInfo(normalized);
  }

  private async executeQueryRows(q: ExpoQueryObject, resolveDimensions: boolean = true): Promise<NextAssetInfo[]> {
    const rows: NextAssetInfo[] = [];
    if (q.count === 0) {
      return rows;
    }
    let after: string = '0';
    while (true) {
      const options: Options = { first: 100, after: after, album: q.albumId };
      const page = await this.query(options, undefined, resolveDimensions);
      for (let i = 0; i < page.assets.length; i++) {
        const normalized = normalizeNextAsset(page.assets[i]);
        if (matchesAllFilters(normalized, q.filters)) {
          rows.push(normalized);
        }
      }
      const reachedLimit = q.count >= 0 && q.sorts.length === 0 && rows.length >= q.start + q.count;
      if (!page.hasNextPage || after === page.endCursor || reachedLimit) {
        break;
      }
      after = page.endCursor;
    }
    if (q.sorts.length > 0) {
      rows.sort((a: NextAssetInfo, b: NextAssetInfo) => compareRows(a, b, q.sorts));
    }
    if (q.count < 0) {
      return rows.slice(q.start);
    }
    return rows.slice(q.start, q.start + q.count);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      Events('mediaLibraryDidChange');

      AsyncFunction('getPermissionsAsync', async (args: Object[]) => {
        const writeOnly = args.length > 0 && Boolean(args[0]);
        return this.checkMediaPermissions(writeOnly);
      });
      AsyncFunction('requestPermissionsAsync', async (args: Object[]) => {
        const writeOnly = args.length > 0 && Boolean(args[0]);
        return this.requestMediaPermissions(writeOnly);
      });
      const presentPicker = async (args: Object[]): Promise<null> => {
        const rawTypes = args.length > 0 && Array.isArray(args[0]) ? args[0] as string[] : [];
        return this.presentMediaPermissionsPicker(rawTypes);
      };
      AsyncFunction('presentPermissionsPicker', presentPicker);
      AsyncFunction('presentPermissionsPickerAsync', presentPicker);

      OnStartObserving('mediaLibraryDidChange', () => {
        this.observingChanges = true;
        this.startChangeObserver();
      });
      OnStopObserving('mediaLibraryDidChange', () => {
        this.observingChanges = false;
        this.stopChangeObserver();
      });
      OnDestroy(() => {
        this.observingChanges = false;
        this.stopChangeObserver();
      });

      Class('Asset', () => {
        Constructor((args: Object[]): Object => {
          return new ExpoAssetObject(args[0] as string);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoAssetObject).id);

        StaticAsyncFunction('create', async (args: Object[]) => {
          if (args.length === 0 || typeof args[0] !== 'string') {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a media URI string');
          }
          const uri = args[0] as string;
          let targetAlbumId: string = '';
          if (args.length > 1 && args[1] !== undefined && args[1] !== null) {
            const albumArg = args[1] as ExpoAlbumObject;
            if (!albumArg || typeof albumArg.id !== 'string' || albumArg.id.trim().length === 0) {
              throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a valid Album instance');
            }
            const existingAlbum = await this.findAlbum(albumArg.id, false);
            if (!existingAlbum) {
              throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
            }
            targetAlbumId = albumArg.id;
          }
          const savedUri = await this.save(uri);
          let resolvedUri = savedUri;
          if (targetAlbumId.length > 0) {
            resolvedUri = await this.addAssetToAlbumAndResolveUri(savedUri, targetAlbumId);
          }
          const page = await this.query({ first: 1 }, resolvedUri);
          if (page.assets.length === 0) {
            throw new ExpoError('ERR_ASSET_NOT_FOUND', 'Saved asset is not readable');
          }
          return ExpoAssetObject.fromData(page.assets[0]);
        });

        StaticAsyncFunction('delete', async (args: Object[]): Promise<null> => {
          if (args.length === 0 || !Array.isArray(args[0])) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected an array of Asset instances');
          }
          const assets = args[0] as ExpoAssetObject[];
          const ids: string[] = [];
          for (let i = 0; i < assets.length; i++) {
            const entry = assets[i];
            if (!entry || typeof entry.id !== 'string' || entry.id.trim().length === 0) {
              throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected valid Asset instances');
            }
            ids.push(entry.id);
          }
          await this.deleteAssetIds(ids);
          for (let i = 0; i < assets.length; i++) {
            assets[i].record = null;
          }
          return null;
        });

        AsyncFunction('getInfo', async (args: Object[]) => {
          return this.loadAssetInfo(args[0] as ExpoAssetObject);
        });
        AsyncFunction('getUri', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).uri);
        AsyncFunction('getFilename', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).filename);
        AsyncFunction('getWidth', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).width);
        AsyncFunction('getHeight', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).height);
        AsyncFunction('getMediaType', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).mediaType);
        AsyncFunction('getDuration', async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).duration);
        AsyncFunction(
          'getModificationTime',
          async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).modificationTime
        );
        AsyncFunction(
          'getCreationTime',
          async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).creationTime
        );
        AsyncFunction(
          'getFavorite',
          async (args: Object[]) => (await this.loadAssetInfo(args[0] as ExpoAssetObject)).isFavorite
        );
        AsyncFunction('getShape', async (args: Object[]) => {
          const info = await this.loadAssetInfo(args[0] as ExpoAssetObject);
          if (info.width > 0 && info.height > 0) {
            const shape: ShapeRecord = { width: info.width, height: info.height };
            return shape;
          }
          return null;
        });
        AsyncFunction('setFavorite', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoAssetObject;
          const value = args[1];
          if (typeof value !== 'boolean') {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a boolean');
          }
          await this.setAssetFavorite(self.id, value as boolean);
          self.record = null;
          return null;
        });
        AsyncFunction('getExif', async (args: Object[]) => {
          const self = args[0] as ExpoAssetObject;
          const row = await this.photo(self.id);
          return this.readExif(row);
        });
        AsyncFunction('getLocation', async (args: Object[]) => {
          const self = args[0] as ExpoAssetObject;
          const row = await this.photo(self.id);
          const data = await this.readExif(row);
          const lat = parseCoordinate(data['GPSLatitude'], data['GPSLatitudeRef'], 90);
          const lng = parseCoordinate(data['GPSLongitude'], data['GPSLongitudeRef'], 180);
          if (lat === null || lng === null) {
            return null;
          }
          return new LocationData(lat, lng);
        });
        AsyncFunction('getMediaSubtypes', async (): Promise<Object> => {
          throw new ExpoError('ERR_UNAVAILABLE', 'getMediaSubtypes is only available on iOS');
        });
        AsyncFunction('getLivePhotoVideoUri', async (): Promise<Object> => {
          throw new ExpoError('ERR_UNAVAILABLE', 'getLivePhotoVideoUri is only available on iOS');
        });
        AsyncFunction('getIsInCloud', async (): Promise<Object> => {
          throw new ExpoError('ERR_UNAVAILABLE', 'getIsInCloud is only available on iOS');
        });
        AsyncFunction('getOrientation', async (): Promise<Object> => {
          throw new ExpoError('ERR_UNAVAILABLE', 'getOrientation is only available on iOS');
        });
        AsyncFunction('getAlbums', async (args: Object[]) => {
          const self = args[0] as ExpoAssetObject;
          await this.loadAssetInfo(self);
          const albums = await this.fetchAlbums(false);
          const matches: ExpoAlbumObject[] = [];
          for (let i = 0; i < albums.length; i++) {
            const albumRecord: AlbumRecord = albums[i];
            const page = await this.query({ first: 1, album: albumRecord.id }, self.id, false);
            if (page.assets.length > 0) {
              matches.push(new ExpoAlbumObject(albumRecord.id));
            }
          }
          return matches;
        });
        AsyncFunction('delete', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoAssetObject;
          await this.deleteAssetIds([self.id]);
          self.record = null;
          return null;
        });
      });

      Class('Album', () => {
        Constructor((args: Object[]): Object => {
          return new ExpoAlbumObject(args[0] as string);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoAlbumObject).id);

        StaticAsyncFunction('getAll', async () => {
          const rows = await this.fetchAlbums(false);
          return rows.map((row: AlbumRecord) => new ExpoAlbumObject(row.id));
        });
        StaticAsyncFunction('get', async (args: Object[]) => {
          const album = await this.findAlbum(args[0] as string, true);
          return album ? new ExpoAlbumObject(album.albumUri) : null;
        });
        StaticAsyncFunction('create', async (): Promise<Object> => {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'Album.create is restricted by HarmonyOS PhotoAccessHelper'
          );
        });
        StaticAsyncFunction('delete', async (): Promise<Object> => {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'Album.delete is restricted by HarmonyOS PhotoAccessHelper'
          );
        });

        AsyncFunction('delete', async (): Promise<Object> => {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'Album.delete is restricted by HarmonyOS PhotoAccessHelper'
          );
        });
        AsyncFunction('getTitle', async (args: Object[]) => {
          const self = args[0] as ExpoAlbumObject;
          const rows = await this.fetchAlbums(true);
          const matched = rows.find((entry: AlbumRecord) => entry.id === self.id);
          if (!matched) {
            throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Album not found');
          }
          return matched.title;
        });
        AsyncFunction('add', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoAlbumObject;
          if (args.length < 2 || args[1] === null || args[1] === undefined) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected an Asset or array of Assets');
          }
          const raw = args[1];
          const ids: string[] = [];
          if (Array.isArray(raw)) {
            const list = raw as ExpoAssetObject[];
            for (let i = 0; i < list.length; i++) {
              const entry = list[i];
              if (!entry || typeof entry.id !== 'string' || entry.id.trim().length === 0) {
                throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected valid Asset instances');
              }
              ids.push(entry.id);
            }
          } else {
            const single = raw as ExpoAssetObject;
            if (!single || typeof single.id !== 'string' || single.id.trim().length === 0) {
              throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a valid Asset instance');
            }
            ids.push(single.id);
          }
          await this.membership(ids, self.id, true);
          return null;
        });
        AsyncFunction('removeAssets', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoAlbumObject;
          if (args.length < 2 || !Array.isArray(args[1])) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected an array of Assets');
          }
          const list = args[1] as ExpoAssetObject[];
          const ids: string[] = [];
          for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            if (!entry || typeof entry.id !== 'string' || entry.id.trim().length === 0) {
              throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected valid Asset instances');
            }
            ids.push(entry.id);
          }
          await this.membership(ids, self.id, false);
          return null;
        });
        AsyncFunction('getAssets', async (args: Object[]) => {
          const self = args[0] as ExpoAlbumObject;
          const q = new ExpoQueryObject();
          q.albumId = self.id;
          const rows = await this.executeQueryRows(q);
          return rows.map((row: NextAssetInfo) => ExpoAssetObject.fromInfo(row));
        });
      });

      Class('Query', () => {
        Constructor((): Object => {
          return new ExpoQueryObject();
        });

        Function('eq', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          const field = args[1] as string;
          const value: Object | null = args.length > 2 && args[2] !== undefined ? args[2] : null;
          self.filters.push({ op: 'eq', field: field, value: value });
          return self;
        });
        Function('within', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          const field = args[1] as string;
          const values = args.length > 2 && Array.isArray(args[2]) ? args[2] as Object[] : [];
          self.filters.push({ op: 'within', field: field, values: values });
          return self;
        });
        Function('gt', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          if (args.length < 3 || typeof args[1] !== 'string' || !Number.isFinite(Number(args[2]))) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a field name and finite number');
          }
          self.filters.push({ op: 'gt', field: args[1] as string, num: Number(args[2]) });
          return self;
        });
        Function('gte', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          if (args.length < 3 || typeof args[1] !== 'string' || !Number.isFinite(Number(args[2]))) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a field name and finite number');
          }
          self.filters.push({ op: 'gte', field: args[1] as string, num: Number(args[2]) });
          return self;
        });
        Function('lt', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          if (args.length < 3 || typeof args[1] !== 'string' || !Number.isFinite(Number(args[2]))) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a field name and finite number');
          }
          self.filters.push({ op: 'lt', field: args[1] as string, num: Number(args[2]) });
          return self;
        });
        Function('lte', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          if (args.length < 3 || typeof args[1] !== 'string' || !Number.isFinite(Number(args[2]))) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a field name and finite number');
          }
          self.filters.push({ op: 'lte', field: args[1] as string, num: Number(args[2]) });
          return self;
        });
        Function('limit', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          const n = args[1] as number;
          if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) {
            throw new RangeError('Invalid media limit');
          }
          self.count = n;
          return self;
        });
        Function('offset', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          const n = args[1] as number;
          if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) {
            throw new RangeError('Invalid media offset');
          }
          self.start = n;
          return self;
        });
        Function('album', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          const album = args.length > 1 ? (args[1] as ExpoAlbumObject) : null;
          if (!album || typeof album.id !== 'string' || album.id.trim().length === 0) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a valid Album instance');
          }
          self.albumId = album.id;
          return self;
        });
        Function('orderBy', (args: Object[]): Object => {
          const self = args[0] as ExpoQueryObject;
          if (args.length < 2 || args[1] === null || args[1] === undefined) {
            throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a sort key or descriptor');
          }
          const raw = args[1];
          if (typeof raw === 'string') {
            self.sorts.push({ key: raw as string, ascending: true });
          } else {
            const desc = raw as SortDescriptorInput;
            if (!desc || typeof desc.key !== 'string') {
              throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected a valid sort descriptor');
            }
            self.sorts.push({
              key: desc.key,
              ascending: desc.ascending !== undefined ? desc.ascending : true,
            });
          }
          return self;
        });
        AsyncFunction('exeForMetadata', async (args: Object[]) => {
          const rows = await this.executeQueryRows(args[0] as ExpoQueryObject, false);
          return rows.map((row: NextAssetInfo) => toAssetMetadata(row));
        });
        AsyncFunction('exe', async (args: Object[]) => {
          const rows = await this.executeQueryRows(args[0] as ExpoQueryObject);
          return rows.map((row: NextAssetInfo) => ExpoAssetObject.fromInfo(row));
        });
      });
    });
  }
}
