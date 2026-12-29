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
const AUDIO_EXTENSIONS: string[] = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus', 'amr', 'wma'];
const INVALID_TITLE_CHARS: string = '.\\/:*?"\'`<>|{}[]';
const PERMISSION_DENIED_CODE = 201;
const MEDIA_PERMISSION_DENIED_CODE = 13900012;

function extractPhotoNumericId(uri: string): number {
  const marker = '/Photo/';
  const markerIdx = uri.indexOf(marker);
  if (markerIdx < 0) {
    return -1;
  }
  const start = markerIdx + marker.length;
  const end = uri.indexOf('/', start);
  const segment = end >= 0 ? uri.substring(start, end) : uri.substring(start);
  if (segment.length === 0) {
    return -1;
  }
  for (let i = 0; i < segment.length; i++) {
    const ch = segment.charCodeAt(i);
    if (ch < 48 || ch > 57) {
      return -1;
    }
  }
  const parsed = Number.parseInt(segment, 10);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : -1;
}

function safeAssetGet(asset: photos.PhotoAsset, key: photos.PhotoKeys): photos.MemberType | undefined {
  try {
    return asset.get(key);
  } catch (_err) {
    return undefined;
  }
}

function maybePermissionError(error: Object): ExpoError | null {
  const bizErr = error as BusinessError;
  if (bizErr.code === PERMISSION_DENIED_CODE || bizErr.code === MEDIA_PERMISSION_DENIED_CODE) {
    return new ExpoError(
      'E_NO_PERMISSIONS',
      bizErr.message || `MEDIA_LIBRARY permission denied (${bizErr.code})`
    );
  }
  return null;
}

function stripUriQueryAndHash(uri: string): string {
  const trimmed = uri.trim();
  const hashIdx = trimmed.indexOf('#');
  const noHash = hashIdx >= 0 ? trimmed.substring(0, hashIdx) : trimmed;
  const queryIdx = noHash.indexOf('?');
  return queryIdx >= 0 ? noHash.substring(0, queryIdx) : noHash;
}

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
    const rawWidth = Number(safeAssetGet(asset, photos.PhotoKeys.WIDTH));
    const rawHeight = Number(safeAssetGet(asset, photos.PhotoKeys.HEIGHT));
    this.width = Number.isFinite(rawWidth) && rawWidth > 0 ? rawWidth : 0;
    this.height = Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 0;
    this.isFavorite = Boolean(safeAssetGet(asset, photos.PhotoKeys.FAVORITE));
    const rawDuration = Number(safeAssetGet(asset, photos.PhotoKeys.DURATION));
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
  const isNegative =
    degrees < 0 ||
    normalizedRef === 'S' ||
    normalizedRef === 'SOUTH' ||
    normalizedRef === '83' ||
    normalizedRef === 'W' ||
    normalizedRef === 'WEST' ||
    normalizedRef === '87';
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
    if (!this.hasDeclaredPermission(target)) {
      const denied = new ExpoPermission(false, false);
      denied.accessPrivileges = 'none';
      return denied;
    }
    const perm = permissions.check(target);
    perm.accessPrivileges = perm.granted ? 'all' : 'none';
    return perm;
  }

  protected async requestMediaPermissions(writeOnly: boolean): Promise<ExpoPermission> {
    const permissions = this.getPermissions();
    const candidates: Permissions[] = writeOnly
      ? ['ohos.permission.WRITE_IMAGEVIDEO']
      : ['ohos.permission.READ_IMAGEVIDEO', 'ohos.permission.WRITE_IMAGEVIDEO'];
    if (!writeOnly && this.hasDeclaredPermission('ohos.permission.MEDIA_LOCATION')) {
      candidates.push('ohos.permission.MEDIA_LOCATION');
    }
    const requested: Permissions[] = candidates.filter((name: Permissions) =>
      this.hasDeclaredPermission(name)
    );
    if (requested.length > 0) {
      await permissions.request(requested);
    }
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
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    } finally {
      await this.releaseHelper(helper);
    }
    this.emitChangeIfNoObserver();
  }

  protected async deleteAssetIds(ids: string[]): Promise<boolean> {
    if (!ids || ids.length === 0) {
      return true;
    }
    const maxBatch = 300;
    try {
      for (let i = 0; i < ids.length; i += maxBatch) {
        const batch = ids.slice(i, i + maxBatch);
        await photos.MediaAssetChangeRequest.deleteAssets(this.appContext.ability, batch);
      }
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    }
    this.emitChangeIfNoObserver();
    return true;
  }

  protected async presentMediaPermissionsPicker(_rawTypes: string[]): Promise<null> {
    throw new ExpoError(
      'ERR_UNAVAILABLE',
      'presentPermissionsPicker is only available on Android 14+ and iOS'
    );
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
        const albumId = args.length > 1 && typeof args[1] === 'string' ? args[1].trim() : '';
        if (albumId.length > 0) {
          const album = await this.findAlbum(albumId, false);
          if (!album) {
            throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
          }
        }
        const uri = await this.save(args[0] as string);
        let targetUri = uri;
        if (albumId.length > 0) {
          targetUri = await this.addAssetToAlbumAndResolveUri(uri, albumId);
        }
        const page = await this.query({ first: 1 }, targetUri);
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
    let helper: photos.PhotoAccessHelper | null = null;
    try {
      helper = photos.getPhotoAccessHelper(this.appContext.ability);
      const callback = (_data: photos.ChangeData): void => {
        this.emitChange();
      };
      helper.registerChange(photos.DefaultChangeUri.DEFAULT_PHOTO_URI, true, callback);
      this.changeHelper = helper;
      this.changeCallback = callback;
    } catch (_err) {
      if (helper !== null) {
        void this.releaseHelper(helper);
      }
      // Permission may not be granted yet; in-app mutations still emit change events.
    }
  }

  protected emitChange(): void {
    if (!this.observingChanges) {
      return;
    }
    this.sendEvent('mediaLibraryDidChange', new MediaChangeEvent());
  }

  protected emitChangeIfNoObserver(): void {
    if (this.changeCallback === null) {
      this.emitChange();
    }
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
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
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
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async findAlbum(value: string, byTitle: boolean): Promise<photos.Album | undefined> {
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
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
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    } finally {
      await this.releaseHelper(helper);
    }
  }

  protected async photo(uri: string): Promise<photos.PhotoAsset> {
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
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
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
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
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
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

  protected async findAlbumPhoto(album: photos.Album, uri: string): Promise<photos.PhotoAsset | undefined> {
    try {
      const predicates = new dataSharePredicates.DataSharePredicates();
      predicates.equalTo(photos.PhotoKeys.URI, uri);
      const query: photos.FetchOptions = { fetchColumns: [], predicates: predicates };
      const result = await album.getAssets(query);
      try {
        if (result.getCount() === 0) {
          return undefined;
        }
        return await result.getFirstObject();
      } finally {
        result.close();
      }
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    }
  }

  protected async listAlbumAssets(
    album: photos.Album,
    minDateAddedSec: number,
    maxCount: number
  ): Promise<photos.PhotoAsset[]> {
    try {
      const predicates = new dataSharePredicates.DataSharePredicates();
      if (minDateAddedSec > 0) {
        predicates.greaterThanOrEqualTo(photos.PhotoKeys.DATE_ADDED, minDateAddedSec);
      }
      predicates.orderByDesc(photos.PhotoKeys.DATE_ADDED);
      const query: photos.FetchOptions = { fetchColumns: [], predicates: predicates };
      const result = await album.getAssets(query);
      try {
        const items: photos.PhotoAsset[] = [];
        const limit = Math.min(result.getCount(), maxCount);
        for (let i = 0; i < limit; i++) {
          items.push(await result.getObjectByPosition(i));
        }
        return items;
      } finally {
        result.close();
      }
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    }
  }

  protected async addAssetToAlbumAndResolveUri(savedUri: string, albumId: string): Promise<string> {
    const album = await this.findAlbum(albumId, false);
    if (!album) {
      throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
    }
    if (typeof album.getAssets !== 'function') {
      await this.membership([savedUri], albumId, true);
      return savedUri;
    }
    const savedPage = await this.query({ first: 1 }, savedUri, false);
    const savedItem = savedPage.assets.length > 0 ? savedPage.assets[0] : undefined;
    const savedCreatedMs = savedItem !== undefined && savedItem.creationTime !== null ? savedItem.creationTime : 0;
    const isVideo = savedItem !== undefined && savedItem.mediaType === 'video';
    const expectedPhotoType = isVideo ? photos.PhotoType.VIDEO : photos.PhotoType.IMAGE;
    const minDateSec = savedCreatedMs > 0
      ? Math.max(0, Math.floor(savedCreatedMs / 1000) - 5)
      : Math.max(0, Math.floor(Date.now() / 1000) - 60);
    const beforeRows = await this.listAlbumAssets(album, minDateSec, 200);
    const beforeUris = new Set<string>();
    for (let i = 0; i < beforeRows.length; i++) {
      beforeUris.add(beforeRows[i].uri);
    }
    await this.membership([savedUri], albumId, true);
    const direct = await this.findAlbumPhoto(album, savedUri);
    if (direct !== undefined) {
      return direct.uri;
    }
    const pickBestCandidate = (candidates: photos.PhotoAsset[]): photos.PhotoAsset | undefined => {
      let bestTyped: photos.PhotoAsset | undefined = undefined;
      let bestTypedId = -2;
      let bestAny: photos.PhotoAsset | undefined = undefined;
      let bestAnyId = -2;
      for (let i = 0; i < candidates.length; i++) {
        const row = candidates[i];
        if (beforeUris.has(row.uri)) {
          continue;
        }
        const numId = extractPhotoNumericId(row.uri);
        if (row.photoType === expectedPhotoType && numId >= bestTypedId) {
          bestTyped = row;
          bestTypedId = numId;
        }
        if (numId >= bestAnyId) {
          bestAny = row;
          bestAnyId = numId;
        }
      }
      return bestTyped !== undefined ? bestTyped : bestAny;
    };
    const afterRows = await this.listAlbumAssets(album, minDateSec, 200);
    const matched = pickBestCandidate(afterRows);
    if (matched !== undefined) {
      return matched.uri;
    }
    const savedNumId = extractPhotoNumericId(savedUri);
    const fallbackRows = await this.listAlbumAssets(album, 0, 30);
    let fallbackBest: photos.PhotoAsset | undefined = undefined;
    let fallbackBestId = savedNumId;
    for (let i = 0; i < fallbackRows.length; i++) {
      const row = fallbackRows[i];
      if (beforeUris.has(row.uri) || row.photoType !== expectedPhotoType) {
        continue;
      }
      const numId = extractPhotoNumericId(row.uri);
      if (numId > fallbackBestId) {
        fallbackBest = row;
        fallbackBestId = numId;
      }
    }
    return fallbackBest !== undefined ? fallbackBest.uri : savedUri;
  }

  protected async membership(ids: string[], id: string, add: boolean): Promise<boolean> {
    const album = await this.findAlbum(id, false);
    if (!album) {
      throw new ExpoError('ERR_ALBUM_NOT_FOUND', 'Unknown album');
    }
    const rows: photos.PhotoAsset[] = [];
    const uniqueIds = Array.from(new Set<string>(ids));
    for (let i = 0; i < uniqueIds.length; i++) {
      if (add) {
        rows.push(await this.photo(uniqueIds[i]));
      } else {
        const existing = await this.findAlbumPhoto(album, uniqueIds[i]);
        if (existing !== undefined) {
          rows.push(existing);
        }
      }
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
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
    try {
      await helper.applyChanges(request);
    } catch (error) {
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    } finally {
      await this.releaseHelper(helper);
    }
    this.emitChangeIfNoObserver();
    return true;
  }

  protected async save(uri: string): Promise<string> {
    if (!uri || !uri.trim()) {
      throw new ExpoError('ERR_INVALID_URI', 'Invalid media file URI');
    }
    const cleanUri = stripUriQueryAndHash(uri);
    let resolvedUri = cleanUri;
    if (cleanUri.startsWith('file:///')) {
      try {
        const decodedPath = decodeURIComponent(cleanUri.slice('file://'.length));
        resolvedUri = fileUri.getUriFromPath(decodedPath);
      } catch (_err) {
        throw new ExpoError('ERR_INVALID_URI', `Malformed media file URI: ${uri}`);
      }
    } else if (cleanUri.startsWith('/')) {
      resolvedUri = fileUri.getUriFromPath(cleanUri);
    }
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
    if (AUDIO_EXTENSIONS.includes(ext)) {
      throw new ExpoError(
        'ERR_UNSUPPORTED_MEDIA_TYPE',
        'HarmonyOS PhotoAccessHelper does not support audio assets'
      );
    }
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
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
    try {
      const stat = await fs.stat(input.fd);
      if (!stat.isFile()) {
        throw new ExpoError('ERR_INVALID_URI', 'Media file URI is not a regular file: ' + uri);
      }
      const hasWrite = this.checkMediaPermissions(true).granted;
      if (hasWrite) {
        let createdUri: string | null = null;
        try {
          const createOptions: photos.CreateOptions = { title: config.title };
          const req = photos.MediaAssetChangeRequest.createAssetRequest(
            this.appContext.ability,
            config.photoType,
            ext,
            createOptions
          );
          const resourceType = isVideo
            ? photos.ResourceType.VIDEO_RESOURCE
            : photos.ResourceType.IMAGE_RESOURCE;
          req.addResource(resourceType, resolvedUri);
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
          const permErr = maybePermissionError(error as Object);
          if (permErr !== null) {
            throw permErr;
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
          this.emitChangeIfNoObserver();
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
      this.emitChangeIfNoObserver();
      return targetUri;
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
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

  protected async query(options: Options, uri?: string, resolveDimensions: boolean = true): Promise<Page> {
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
    const helper = photos.getPhotoAccessHelper(this.appContext.ability);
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
      if (!uri) {
        this.applySortBy(predicates, options?.sortBy);
      }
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
            if (resolveDimensions) {
              await this.resolveImageSize(asset, item);
            }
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
            if (resolveDimensions) {
              await this.resolveImageSize(asset, item);
            }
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
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      const permErr = maybePermissionError(error as Object);
      if (permErr !== null) {
        throw permErr;
      }
      throw error as Error;
    } finally {
      await this.releaseHelper(helper);
    }
  }
}
