import { Permissions, bundleManager } from '@kit.AbilityKit';
import { photoAccessHelper as photos } from '@kit.MediaLibraryKit';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import { image } from '@kit.ImageKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { dataSharePredicates } from '@kit.ArkData';
import {
  AsyncFunction,
  Constant,
  Events,
  ExpoError,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

const VIDEO_EXTENSIONS: string[] = ['mp4', 'mov', 'mkv', '3gp', 'avi', 'webm', 'm4v'];
const INVALID_TITLE_CHARS: string = '.\\/:*?"\'`<>|{}[]';

export class LocationData {
  public latitude: number;
  public longitude: number;

  constructor(latitude: number, longitude: number) {
    this.latitude = latitude;
    this.longitude = longitude;
  }
}

function readTimestampMs(
  asset: photos.PhotoAsset,
  msKey: photos.PhotoKeys,
  secKey: photos.PhotoKeys
): number {
  try {
    const rawMs = Number(asset.get(msKey));
    if (Number.isFinite(rawMs) && rawMs > 0) {
      return rawMs;
    }
  } catch (_err) {
    // Fall back to second-resolution timestamp.
  }
  try {
    const rawSec = Number(asset.get(secKey));
    if (Number.isFinite(rawSec) && rawSec > 0) {
      return rawSec * 1000;
    }
  } catch (_err) {
    // Timestamp unavailable.
  }
  return 0;
}

export class AssetData {
  public id: string;
  public uri: string;
  public filename: string;
  public mediaType: string;
  public width: number;
  public height: number;
  public duration: number | null;
  public isFavorite: boolean;
  public creationTime: number | null;
  public modificationTime: number | null;

  constructor(asset: photos.PhotoAsset, isNext: boolean) {
    this.id = asset.uri;
    this.uri = asset.uri;
    this.filename = asset.displayName;
    const isVideo = asset.photoType === photos.PhotoType.VIDEO;
    this.mediaType = isVideo ? 'video' : (isNext ? 'image' : 'photo');
    const rawWidth = Number(asset.get(photos.PhotoKeys.WIDTH));
    const rawHeight = Number(asset.get(photos.PhotoKeys.HEIGHT));
    this.width = Number.isFinite(rawWidth) && rawWidth > 0 ? rawWidth : 0;
    this.height = Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 0;
    this.isFavorite = Boolean(asset.get(photos.PhotoKeys.FAVORITE));
    const rawDuration = Number(asset.get(photos.PhotoKeys.DURATION));
    if (isNext) {
      this.duration = isVideo && Number.isFinite(rawDuration) && rawDuration > 0
        ? Math.round(rawDuration)
        : null;
    } else {
      this.duration = isVideo && Number.isFinite(rawDuration) && rawDuration > 0
        ? rawDuration / 1000
        : 0;
    }
    const createdMs = readTimestampMs(
      asset,
      photos.PhotoKeys.DATE_ADDED_MS,
      photos.PhotoKeys.DATE_ADDED
    );
    this.creationTime = isNext ? (createdMs > 0 ? createdMs : null) : createdMs;
    const modifiedMs = readTimestampMs(
      asset,
      photos.PhotoKeys.DATE_MODIFIED_MS,
      photos.PhotoKeys.DATE_MODIFIED
    );
    this.modificationTime = isNext ? (modifiedMs > 0 ? modifiedMs : null) : modifiedMs;
  }
}

export class AssetInfoData extends AssetData {
  public localUri: string;
  public exif?: Record<string, string>;
  public location?: LocationData;

  constructor(asset: photos.PhotoAsset, exif?: Record<string, string>, location?: LocationData) {
    super(asset, false);
    this.localUri = asset.uri;
    if (exif !== undefined) {
      this.exif = exif;
    }
    if (location !== undefined) {
      this.location = location;
    }
  }
}

class MediaChangeEvent {
  public hasIncrementalChanges: boolean = false;
}

export class Page {
  public assets: AssetData[] = [];
  public endCursor: string = '';
  public hasNextPage: boolean = false;
  public totalCount: number = 0;
}

export class AlbumRecord {
  public id: string;
  public title: string;
  public assetCount: number;

  constructor(album: photos.Album) {
    this.id = album.albumUri;
    this.title = album.albumName;
    this.assetCount = album.count;
  }
}

export interface Options {
  album?: string;
  first?: number;
  after?: string;
  mediaType?: string[];
  sortBy?: string[];
  createdAfter?: number;
  createdBefore?: number;
}

export interface AlbumsQueryOptions {
  includeSmartAlbums?: boolean;
}

interface MediaTypeConstants {
  audio: string;
  photo: string;
  video: string;
  unknown: string;
  all: string;
}

interface SortByConstants {
  default: string;
  creationTime: string;
  modificationTime: string;
  mediaType: string;
  width: string;
  height: string;
  duration: string;
}

function sanitizeTitle(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length && out.length < 128; i++) {
    const ch = raw.charAt(i);
    out += INVALID_TITLE_CHARS.indexOf(ch) >= 0 ? '_' : ch;
  }
  const trimmed = out.trim();
  return trimmed.length > 0 ? trimmed : 'media';
}

export function parseCoordinate(value: string | undefined, ref: string | undefined, limit: number): number | null {
  if (value === undefined || value.trim().length === 0) {
    return null;
  }
  const tokens = value.trim().split(new RegExp('[ ,\\t°\'"′″]+')).filter((part: string) => part.length > 0);
  if (tokens.length !== 1 && tokens.length !== 3) {
    return null;
  }
  const parts: number[] = [];
  const tokenPattern = new RegExp('^[+-]?\\d+(?:\\.\\d+)?(?:/\\d+)?$');
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!tokenPattern.test(token)) {
      return null;
    }
    const slashIndex = token.indexOf('/');
    let parsed: number;
    if (slashIndex >= 0) {
      const numerator = Number.parseFloat(token.substring(0, slashIndex));
      const denominator = Number.parseFloat(token.substring(slashIndex + 1));
      parsed = denominator === 0 ? Number.NaN : numerator / denominator;
    } else {
      parsed = Number.parseFloat(token);
    }
    if (!Number.isFinite(parsed)) {
      return null;
    }
    if (i > 0 && (parsed < 0 || parsed >= 60)) {
      return null;
    }
    parts.push(parsed);
  }
  const degrees = parts[0];
  const minutes = parts.length > 1 ? parts[1] : 0;
  const seconds = parts.length > 2 ? parts[2] : 0;
  const magnitude = Math.abs(degrees) + minutes / 60 + seconds / 3600;
  if (magnitude > limit) {
    return null;
  }
  const normalizedRef = ref !== undefined ? ref.trim().toUpperCase() : '';
  const isNegative = degrees < 0 || normalizedRef === 'S' || normalizedRef === 'W';
  return isNegative ? -magnitude : magnitude;
}

export class MediaLibraryModule extends Module {
  protected observingChanges: boolean = false;
  protected permissions: ExpoPermissions | null = null;
  protected changeHelper: photos.PhotoAccessHelper | null = null;
  protected changeCallback: ((data: photos.ChangeData) => void) | null = null;

  protected moduleName(): string {
    return 'ExpoMediaLibrary';
  }

  protected isNextModule(): boolean {
    return false;
  }

  protected checkMediaPermissions(writeOnly: boolean): ExpoPermission {
    const permissions = this.getPermissions();
    const target: Permissions = writeOnly
      ? 'ohos.permission.WRITE_IMAGEVIDEO'
      : 'ohos.permission.READ_IMAGEVIDEO';
    const perm = permissions.check(target);
    perm.accessPrivileges = perm.granted ? 'all' : 'none';
    return perm;
  }

  protected async requestMediaPermissions(writeOnly: boolean): Promise<ExpoPermission> {
    const permissions = this.getPermissions();
    const requested: Permissions[] = writeOnly
      ? ['ohos.permission.WRITE_IMAGEVIDEO']
      : ['ohos.permission.READ_IMAGEVIDEO', 'ohos.permission.WRITE_IMAGEVIDEO'];
    if (!writeOnly && this.hasDeclaredPermission('ohos.permission.MEDIA_LOCATION')) {
      requested.push('ohos.permission.MEDIA_LOCATION');
    }
    await permissions.request(requested);
    if (this.observingChanges && this.changeCallback === null) {
      this.startChangeObserver();
    }
    return this.checkMediaPermissions(writeOnly);
  }

  protected async setAssetFavorite(uri: string, value: boolean): Promise<void> {
    if (deviceInfo.sdkApiVersion < 26) {
      throw new ExpoError('ERR_MEDIA_FAVORITE_API', 'Changing favorites requires API 26');
    }
    const row = await this.photo(uri);
    const request = new photos.MediaAssetChangeRequest(row);
    request.setFavorite(value);
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
    try {
      await helper.applyChanges(request);
    } finally {
      await this.releaseHelper(helper);
    }
    this.emitChange();
  }

  protected async deleteAssetIds(ids: string[]): Promise<boolean> {
    if (!ids || ids.length === 0) {
      return true;
    }
    const maxBatch = 300;
    for (let i = 0; i < ids.length; i += maxBatch) {
      const batch = ids.slice(i, i + maxBatch);
      await photos.MediaAssetChangeRequest.deleteAssets(this.appContext.ability, batch);
    }
    this.emitChange();
    return true;
  }

  protected async presentMediaPermissionsPicker(rawTypes: string[]): Promise<null> {
    const options = new photos.PhotoSelectOptions();
    const wantsPhoto = rawTypes.includes('photo') || rawTypes.includes('image');
    const wantsVideo = rawTypes.includes('video');
    if (wantsPhoto && !wantsVideo) {
      options.MIMEType = photos.PhotoViewMIMETypes.IMAGE_TYPE;
    } else if (wantsVideo && !wantsPhoto) {
      options.MIMEType = photos.PhotoViewMIMETypes.VIDEO_TYPE;
    } else {
      options.MIMEType = photos.PhotoViewMIMETypes.IMAGE_VIDEO_TYPE;
    }
    await new photos.PhotoViewPicker().select(options);
    this.emitChange();
    return null;
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      Events('mediaLibraryDidChange');
      const mediaType: MediaTypeConstants = {
        audio: 'audio',
        photo: 'photo',
        video: 'video',
        unknown: 'unknown',
        all: 'all',
      };
      const sortBy: SortByConstants = {
        default: 'default',
        creationTime: 'creationTime',
        modificationTime: 'modificationTime',
        mediaType: 'mediaType',
        width: 'width',
        height: 'height',
        duration: 'duration',
      };
      Constant('MediaType', (): MediaTypeConstants => mediaType);
      Constant('SortBy', (): SortByConstants => sortBy);
      Constant('CHANGE_LISTENER_NAME', (): string => 'mediaLibraryDidChange');
      AsyncFunction('getPermissionsAsync', async (args: Object[]) => {
        const writeOnly = args.length > 0 && Boolean(args[0]);
        return this.checkMediaPermissions(writeOnly);
      });
      AsyncFunction('requestPermissionsAsync', async (args: Object[]) => {
        const writeOnly = args.length > 0 && Boolean(args[0]);
        return this.requestMediaPermissions(writeOnly);
      });
      AsyncFunction('getAlbumsAsync', async (args: Object[]) => {
        const options = args.length > 0 && args[0] !== null && args[0] !== undefined
          ? args[0] as AlbumsQueryOptions
          : undefined;
        const includeSmartAlbums = options?.includeSmartAlbums === true;
        return await this.fetchAlbums(includeSmartAlbums);
      });
      AsyncFunction('getAlbumAsync', async (args: Object[]) => {
        const album = await this.findAlbum(args[0] as string, true);
        return album ? new AlbumRecord(album) : null;
      });
      AsyncFunction('addAssetsToAlbumAsync', (args: Object[]) =>
        this.membership(args[0] as string[], args[1] as string, true));
      AsyncFunction('removeAssetsFromAlbumAsync', (args: Object[]) =>
        this.membership(args[0] as string[], args[1] as string, false));
      AsyncFunction('setFavorite', async (args: Object[]) => {
        await this.setAssetFavorite(args[0] as string, args[1] as boolean);
        return null;
      });
      AsyncFunction('getExif', async (args: Object[]) => {
        const row = await this.photo(args[0] as string);
        return await this.readExif(row);
      });
      AsyncFunction('deleteAssetsAsync', async (args: Object[]) => {
        const ids = args[0] as string[];
        return this.deleteAssetIds(ids);
      });
      AsyncFunction('getAssetsAsync', (args: Object[]) => {
        const options = args.length > 0 && args[0] !== null && args[0] !== undefined
          ? args[0] as Options
          : {} as Options;
        return this.query(options);
      });
      AsyncFunction('getAssetInfoAsync', async (args: Object[]) => {
        const id = args[0] as string;
        if (this.isNextModule()) {
          const page = await this.query({ first: 1 }, id);
          return page.assets.length > 0 ? page.assets[0] : null;
        }
        return await this.legacyAssetInfo(id);
      });
      AsyncFunction('createAssetAsync', async (args: Object[]) => {
        const uri = await this.save(args[0] as string);
        const albumId = args.length > 1 && typeof args[1] === 'string' ? args[1].trim() : '';
        if (albumId.length > 0) {
          await this.membership([uri], albumId, true);
        }
        const page = await this.query({ first: 1 }, uri);
        if (page.assets.length === 0) {
          throw new ExpoError('ERR_ASSET_NOT_FOUND', 'Saved asset is not readable');
        }
        return page.assets[0];
      });
      AsyncFunction('saveToLibraryAsync', async (args: Object[]): Promise<null> => {
        await this.save(args[0] as string);
        return null;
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
    });
  }

  protected getPermissions(): ExpoPermissions {
    if (this.permissions === null) {
      this.permissions = new ExpoPermissions(this.appContext);
    }
    return this.permissions;
  }

  protected hasDeclaredPermission(name: string): boolean {
    try {
      const info = bundleManager.getBundleInfoForSelfSync(
        bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_REQUESTED_PERMISSION
      );
      const details = info.reqPermissionDetails;
      if (!details) {
        return false;
      }
      for (let i = 0; i < details.length; i++) {
        if (details[i].name === name) {
          return true;
        }
      }
      return false;
    } catch (_err) {
      return false;
    }
  }

  protected startChangeObserver(): void {
    if (this.changeCallback !== null) {
      return;
    }
    try {
      const helper = photos.getPhotoAccessHelper(this.appContext.ability);
      const callback = (_data: photos.ChangeData): void => {
        this.emitChange();
      };
      helper.registerChange(photos.DefaultChangeUri.DEFAULT_PHOTO_URI, true, callback);
      this.changeHelper = helper;
      this.changeCallback = callback;
    } catch (_err) {
      // Permission may not be granted yet; in-app mutations still emit change events.
    }
  }

  protected emitChange(): void {
    this.sendEvent('mediaLibraryDidChange', new MediaChangeEvent());
  }

  protected stopChangeObserver(): void {
    const helper = this.changeHelper;
    const callback = this.changeCallback;
    this.changeHelper = null;
    this.changeCallback = null;
    if (helper !== null && callback !== null) {
      try {
        helper.unRegisterChange(photos.DefaultChangeUri.DEFAULT_PHOTO_URI, callback);
      } catch (_err) {
        // Ignore teardown error.
      }
      void this.releaseHelper(helper);
    }
  }

  protected async releaseHelper(helper: photos.PhotoAccessHelper): Promise<void> {
    try {
      await helper.release();
    } catch (_err) {
      // Ignore release failure.
    }
  }

  protected async fetchAlbums(includeSmartAlbums: boolean): Promise<AlbumRecord[]> {
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    const records: AlbumRecord[] = [];
    const seen = new Set<string>();
    try {
      const userResult = await helper.getAlbums(
        photos.AlbumType.USER,
        photos.AlbumSubtype.USER_GENERIC
      );
      try {
        const userAlbums = await userResult.getAllObjects();
        for (let i = 0; i < userAlbums.length; i++) {
          const item = userAlbums[i];
          if (!seen.has(item.albumUri)) {
            seen.add(item.albumUri);
            records.push(new AlbumRecord(item));
          }
        }
      } finally {
        userResult.close();
      }
      if (includeSmartAlbums) {
        try {
          const sysResult = await helper.getAlbums(
            photos.AlbumType.SYSTEM,
            photos.AlbumSubtype.ANY
          );
          try {
            const sysAlbums = await sysResult.getAllObjects();
            for (let i = 0; i < sysAlbums.length; i++) {
              const item = sysAlbums[i];
              if (!seen.has(item.albumUri)) {
                seen.add(item.albumUri);
                records.push(new AlbumRecord(item));
              }
            }
          } finally {
            sysResult.close();
          }
        } catch (_err) {
          // System albums query is optional.
        }
      }
      return records;
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async findAlbum(value: string, byTitle: boolean): Promise<photos.Album | undefined> {
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      const userResult = await helper.getAlbums(
        photos.AlbumType.USER,
        photos.AlbumSubtype.USER_GENERIC
      );
      try {
        const userAlbums = await userResult.getAllObjects();
        const found = userAlbums.find((row: photos.Album) =>
          (byTitle ? row.albumName : row.albumUri) === value
        );
        if (found !== undefined) {
          return found;
        }
      } finally {
        userResult.close();
      }
      try {
        const sysResult = await helper.getAlbums(
          photos.AlbumType.SYSTEM,
          photos.AlbumSubtype.ANY
        );
        try {
          const sysAlbums = await sysResult.getAllObjects();
          return sysAlbums.find((row: photos.Album) =>
            (byTitle ? row.albumName : row.albumUri) === value
          );
        } finally {
          sysResult.close();
        }
      } catch (_err) {
        return undefined;
      }
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async photo(uri: string): Promise<photos.PhotoAsset> {
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      const predicates = new dataSharePredicates.DataSharePredicates();
      predicates.equalTo(photos.PhotoKeys.URI, uri);
      const query: photos.FetchOptions = { fetchColumns: [], predicates: predicates };
      const result = await helper.getAssets(query);
      try {
        if (result.getCount() !== 1) {
          throw new ExpoError('ERR_ASSET_NOT_FOUND', 'Expected one accessible media asset');
        }
        return await result.getFirstObject();
      } finally {
        result.close();
      }
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async readExif(row: photos.PhotoAsset): Promise<Record<string, string>> {
    const output: Record<string, string> = {};
    if (row.photoType !== photos.PhotoType.IMAGE) {
      return output;
    }
    let input: fs.File | null = null;
    try {
      input = await fs.open(row.uri, fs.OpenMode.READ_ONLY);
      const source = image.createImageSource(input.fd);
      if (source === undefined) {
        return output;
      }
      try {
        const keys: image.PropertyKey[] = [
          image.PropertyKey.IMAGE_WIDTH,
          image.PropertyKey.IMAGE_LENGTH,
          image.PropertyKey.MAKE,
          image.PropertyKey.MODEL,
          image.PropertyKey.ORIENTATION,
          image.PropertyKey.DATE_TIME_ORIGINAL,
          image.PropertyKey.EXPOSURE_TIME,
          image.PropertyKey.F_NUMBER,
          image.PropertyKey.ISO_SPEED_RATINGS,
          image.PropertyKey.GPS_LATITUDE,
          image.PropertyKey.GPS_LONGITUDE,
          image.PropertyKey.GPS_LATITUDE_REF,
          image.PropertyKey.GPS_LONGITUDE_REF,
        ];
        const values = await source.getImageProperties(keys);
        keys.forEach((key: image.PropertyKey) => {
          const value = values[key];
          if (value !== null && value !== undefined && value !== 'default_exif_value') {
            output[key] = value;
          }
        });
        return output;
      } finally {
        await source.release();
      }
    } catch (_err) {
      return output;
    } finally {
      if (input !== null) {
        try {
          await fs.close(input);
        } catch (_err) {
          // Ignore close failure.
        }
      }
    }
  }

  protected async resolveImageSize(asset: photos.PhotoAsset, data: AssetData): Promise<void> {
    if (asset.photoType !== photos.PhotoType.IMAGE || (data.width > 0 && data.height > 0)) {
      return;
    }
    let input: fs.File | null = null;
    let source: image.ImageSource | null = null;
    try {
      input = await fs.open(asset.uri, fs.OpenMode.READ_ONLY);
      const created = image.createImageSource(input.fd);
      if (created === undefined) {
        return;
      }
      source = created;
      const info = await source.getImageInfo();
      if (data.width <= 0 && info.size.width > 0) {
        data.width = info.size.width;
      }
      if (data.height <= 0 && info.size.height > 0) {
        data.height = info.size.height;
      }
    } catch (_err) {
      // Keep existing dimensions if ImageSource cannot decode the file.
    } finally {
      if (source !== null) {
        try {
          await source.release();
        } catch (_err) {
          // Ignore release failure.
        }
      }
      if (input !== null) {
        try {
          await fs.close(input);
        } catch (_err) {
          // Ignore close failure.
        }
      }
    }
  }

  protected async legacyAssetInfo(uri: string): Promise<AssetInfoData | null> {
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      const predicates = new dataSharePredicates.DataSharePredicates();
      predicates.equalTo(photos.PhotoKeys.URI, uri);
      const columns: string[] = [
        photos.PhotoKeys.WIDTH,
        photos.PhotoKeys.HEIGHT,
        photos.PhotoKeys.DURATION,
        photos.PhotoKeys.DATE_ADDED,
        photos.PhotoKeys.DATE_MODIFIED,
        photos.PhotoKeys.DATE_ADDED_MS,
        photos.PhotoKeys.DATE_MODIFIED_MS,
        photos.PhotoKeys.FAVORITE,
      ];
      const fetchOptions: photos.FetchOptions = { fetchColumns: columns, predicates: predicates };
      const result = await helper.getAssets(fetchOptions);
      try {
        if (result.getCount() === 0) {
          return null;
        }
        const asset = await result.getFirstObject();
        const exif = await this.readExif(asset);
        const lat = parseCoordinate(
          exif[image.PropertyKey.GPS_LATITUDE],
          exif[image.PropertyKey.GPS_LATITUDE_REF],
          90
        );
        const lng = parseCoordinate(
          exif[image.PropertyKey.GPS_LONGITUDE],
          exif[image.PropertyKey.GPS_LONGITUDE_REF],
          180
        );
        const location = lat !== null && lng !== null ? new LocationData(lat, lng) : undefined;
        const data = new AssetInfoData(asset, exif, location);
        await this.resolveImageSize(asset, data);
        return data;
      } finally {
        result.close();
      }
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async membership(ids: string[], id: string, add: boolean): Promise<boolean> {
    const album = await this.findAlbum(id, false);
    if (!album) {
      throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
    }
    const rows: photos.PhotoAsset[] = [];
    const uniqueIds = Array.from(new Set<string>(ids));
    for (let i = 0; i < uniqueIds.length; i++) {
      rows.push(await this.photo(uniqueIds[i]));
    }
    if (rows.length === 0) {
      return true;
    }
    const request = new photos.MediaAlbumChangeRequest(album);
    if (add) {
      request.addAssets(rows);
    } else {
      request.removeAssets(rows);
    }
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      await helper.applyChanges(request);
    } finally {
      await this.releaseHelper(helper);
    }
    this.emitChange();
    return true;
  }

  protected async save(uri: string): Promise<string> {
    if (!uri || !uri.trim()) {
      throw new ExpoError('ERR_INVALID_URI', 'Invalid media file URI');
    }
    const resolvedUri = uri.startsWith('/') ? fileUri.getUriFromPath(uri) : uri;
    let name: string;
    try {
      name = new fileUri.FileUri(resolvedUri).name;
    } catch (_err) {
      throw new ExpoError('ERR_INVALID_URI', `Malformed media file URI: ${uri}`);
    }
    const dotIndex = name.lastIndexOf('.');
    if (dotIndex <= 0 || dotIndex === name.length - 1) {
      throw new ExpoError(
        'ERR_INVALID_URI',
        `Media file URI must include a valid file extension: ${uri}`
      );
    }
    const ext = name.slice(dotIndex + 1).toLowerCase();
    const isVideo = VIDEO_EXTENSIONS.includes(ext);
    const config: photos.PhotoCreationConfig = {
      title: sanitizeTitle(name.substring(0, dotIndex)),
      fileNameExtension: ext,
      photoType: isVideo ? photos.PhotoType.VIDEO : photos.PhotoType.IMAGE,
    };
    let input: fs.File;
    try {
      input = await fs.open(resolvedUri, fs.OpenMode.READ_ONLY);
    } catch (_err) {
      throw new ExpoError('ERR_INVALID_URI', `Unable to read source media file: ${uri}`);
    }
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      const stat = await fs.stat(input.fd);
      if (!stat.isFile()) {
        throw new ExpoError('ERR_INVALID_URI', 'Media file URI is not a regular file: ' + uri);
      }
      const hasWrite = this.getPermissions().check('ohos.permission.WRITE_IMAGEVIDEO').granted;
      if (hasWrite) {
        const sourceUri = uri.startsWith('file://')
          ? uri
          : new fileUri.FileUri(resolvedUri).toString();
        let createdUri: string | null = null;
        try {
          const createOptions: photos.CreateOptions = { title: config.title };
          const req = photos.MediaAssetChangeRequest.createAssetRequest(
            this.context.ability,
            config.photoType,
            ext,
            createOptions
          );
          const resourceType = isVideo
            ? photos.ResourceType.VIDEO_RESOURCE
            : photos.ResourceType.IMAGE_RESOURCE;
          req.addResource(resourceType, sourceUri);
          await helper.applyChanges(req);
          const created: photos.PhotoAsset | null = req.getAsset();
          if (created === null || created === undefined || created.uri.length === 0) {
            throw new ExpoError('ERR_MEDIA_LIBRARY_SAVE', 'Failed to obtain created media asset');
          }
          createdUri = created.uri;
        } catch (error) {
          if (error instanceof ExpoError) {
            throw error;
          }
          const bizErr = error as BusinessError;
          if (bizErr.code !== 13900002) {
            if (error instanceof Error) {
              throw error;
            }
            throw new ExpoError(
              'ERR_MEDIA_LIBRARY_SAVE',
              bizErr.message ?? 'Failed to create media asset'
            );
          }
        }
        if (createdUri !== null) {
          this.emitChange();
          return createdUri;
        }
      }
      const selected = await helper.showAssetsCreationDialog([resolvedUri], [config]);
      if (!selected || selected.length === 0) {
        throw new ExpoError('ERR_MEDIA_LIBRARY_CANCELED', 'Save cancelled');
      }
      const targetUri = selected[0];
      if (!targetUri || targetUri.indexOf('://') < 0) {
        throw new ExpoError('ERR_MEDIA_LIBRARY_SAVE', `Failed to create media asset: ${targetUri}`);
      }
      const output = await fs.open(targetUri, fs.OpenMode.WRITE_ONLY);
      try {
        await fs.copyFile(input.fd, output.fd);
      } finally {
        await fs.close(output);
      }
      this.emitChange();
      return targetUri;
    } finally {
      try {
        await fs.close(input);
      } catch (_err) {
        // Ignore close failure.
      }
      await this.releaseHelper(helper);
    }
  }

  protected applySortBy(predicates: dataSharePredicates.DataSharePredicates, sortBy?: string[]): void {
    if (!sortBy || sortBy.length === 0) {
      predicates.orderByDesc(photos.PhotoKeys.DATE_ADDED);
      return;
    }
    let applied = false;
    for (let i = 0; i < sortBy.length; i++) {
      const raw = sortBy[i];
      const parts = raw.trim().split(' ');
      const key = parts[0];
      const ascending = parts.length > 1 && parts[1].toUpperCase() === 'ASC';
      let column: string = '';
      if (key === 'creationTime' || key === 'default') {
        column = photos.PhotoKeys.DATE_ADDED;
      } else if (key === 'modificationTime') {
        column = photos.PhotoKeys.DATE_MODIFIED;
      } else if (key === 'mediaType') {
        column = photos.PhotoKeys.PHOTO_TYPE;
      } else if (key === 'width') {
        column = photos.PhotoKeys.WIDTH;
      } else if (key === 'height') {
        column = photos.PhotoKeys.HEIGHT;
      } else if (key === 'duration') {
        column = photos.PhotoKeys.DURATION;
      }
      if (column.length > 0) {
        if (key === 'default' || !ascending) {
          predicates.orderByDesc(column);
        } else {
          predicates.orderByAsc(column);
        }
        applied = true;
      }
    }
    if (!applied) {
      predicates.orderByDesc(photos.PhotoKeys.DATE_ADDED);
    }
  }

  protected async query(options: Options, uri?: string): Promise<Page> {
    if (
      (options?.after !== undefined && options.after !== '' &&
        (!Number.isSafeInteger(Number(options.after)) || Number(options.after) < 0)) ||
      (options?.first !== undefined && (!Number.isSafeInteger(options.first) || options.first < 0))
    ) {
      throw new ExpoError('ERR_MEDIA_PAGE', 'Invalid media page');
    }
    if (options?.first === 0) {
      const empty = new Page();
      empty.endCursor = String(Number(options?.after ?? 0));
      return empty;
    }
    if (options?.mediaType && options.mediaType.length > 0) {
      const wantsPhoto = options.mediaType.includes('photo') ||
        options.mediaType.includes('image') ||
        options.mediaType.includes('all');
      const wantsVideo = options.mediaType.includes('video') ||
        options.mediaType.includes('all');
      if (!wantsPhoto && !wantsVideo) {
        const empty = new Page();
        empty.endCursor = String(Number(options?.after ?? 0));
        return empty;
      }
    }
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    try {
      const predicates = new dataSharePredicates.DataSharePredicates();
      if (uri) {
        predicates.equalTo(photos.PhotoKeys.URI, uri);
      }
      if (options?.mediaType && options.mediaType.length > 0) {
        const wantsPhoto = options.mediaType.includes('photo') ||
          options.mediaType.includes('image') ||
          options.mediaType.includes('all');
        const wantsVideo = options.mediaType.includes('video') ||
          options.mediaType.includes('all');
        if (wantsPhoto && !wantsVideo) {
          predicates.equalTo(photos.PhotoKeys.PHOTO_TYPE, photos.PhotoType.IMAGE);
        } else if (wantsVideo && !wantsPhoto) {
          predicates.equalTo(photos.PhotoKeys.PHOTO_TYPE, photos.PhotoType.VIDEO);
        }
      }
      if (options?.createdAfter !== undefined && Number.isFinite(options.createdAfter)) {
        predicates.greaterThanOrEqualTo(
          photos.PhotoKeys.DATE_ADDED,
          Math.floor(options.createdAfter / 1000)
        );
      }
      if (options?.createdBefore !== undefined && Number.isFinite(options.createdBefore)) {
        predicates.lessThanOrEqualTo(
          photos.PhotoKeys.DATE_ADDED,
          Math.ceil(options.createdBefore / 1000)
        );
      }
      this.applySortBy(predicates, options?.sortBy);
      const columns: string[] = [
        photos.PhotoKeys.WIDTH,
        photos.PhotoKeys.HEIGHT,
        photos.PhotoKeys.DURATION,
        photos.PhotoKeys.DATE_ADDED,
        photos.PhotoKeys.DATE_MODIFIED,
        photos.PhotoKeys.DATE_ADDED_MS,
        photos.PhotoKeys.DATE_MODIFIED_MS,
        photos.PhotoKeys.FAVORITE,
      ];
      const fetchOptions: photos.FetchOptions = { fetchColumns: columns, predicates: predicates };
      let result: photos.FetchResult<photos.PhotoAsset>;
      if (options?.album) {
        const album = await this.findAlbum(options.album, false);
        if (!album) {
          throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
        }
        result = await album.getAssets(fetchOptions);
      } else {
        result = await helper.getAssets(fetchOptions);
      }
      const isNext = this.isNextModule();
      try {
        const page = new Page();
        const rawCount = result.getCount();
        const offset = options?.after !== undefined && options.after !== '' ? Number(options.after) : 0;
        const limit = options?.first ?? 20;
        const hasAfterFilter = options?.createdAfter !== undefined && Number.isFinite(options.createdAfter);
        const hasBeforeFilter = options?.createdBefore !== undefined && Number.isFinite(options.createdBefore);
        if (!hasAfterFilter && !hasBeforeFilter) {
          page.totalCount = rawCount;
          const end = Math.min(rawCount, offset + limit);
          for (let i = offset; i < end; i++) {
            const asset = await result.getObjectByPosition(i);
            const item = new AssetData(asset, isNext);
            await this.resolveImageSize(asset, item);
            page.assets.push(item);
          }
          page.endCursor = String(end);
          page.hasNextPage = end < rawCount;
          return page;
        }
        const minCreated = hasAfterFilter ? (options.createdAfter as number) : Number.NEGATIVE_INFINITY;
        const maxCreated = hasBeforeFilter ? (options.createdBefore as number) : Number.POSITIVE_INFINITY;
        let matchedCount = 0;
        let lastConsumedEnd = offset;
        for (let i = 0; i < rawCount; i++) {
          const asset = await result.getObjectByPosition(i);
          const createdMs = readTimestampMs(
            asset,
            photos.PhotoKeys.DATE_ADDED_MS,
            photos.PhotoKeys.DATE_ADDED
          );
          if (hasAfterFilter && !(createdMs > minCreated)) {
            continue;
          }
          if (hasBeforeFilter && !(createdMs < maxCreated)) {
            continue;
          }
          if (matchedCount >= offset && page.assets.length < limit) {
            const item = new AssetData(asset, isNext);
            await this.resolveImageSize(asset, item);
            page.assets.push(item);
            lastConsumedEnd = matchedCount + 1;
          }
          matchedCount++;
        }
        page.totalCount = matchedCount;
        if (page.assets.length === 0) {
          page.endCursor = String(Math.min(offset, matchedCount));
          page.hasNextPage = false;
        } else {
          page.endCursor = String(lastConsumedEnd);
          page.hasNextPage = lastConsumedEnd < matchedCount;
        }
        return page;
      } finally {
        result.close();
      }
    } finally {
      await this.releaseHelper(helper);
    }
  }
}
