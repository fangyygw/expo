import { BusinessError } from '@kit.BasicServicesKit';
import { cameraPicker, camera } from '@kit.CameraKit';
import { photoAccessHelper as photos } from '@kit.MediaLibraryKit';
import { media } from '@kit.MediaKit';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import {
  AsyncFunction,
  ExpoError,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

const EXIF_KEYS: image.PropertyKey[] = [
  image.PropertyKey.IMAGE_WIDTH,
  image.PropertyKey.IMAGE_LENGTH,
  image.PropertyKey.MAKE,
  image.PropertyKey.MODEL,
  image.PropertyKey.ORIENTATION,
  image.PropertyKey.DATE_TIME,
  image.PropertyKey.EXPOSURE_TIME,
  image.PropertyKey.F_NUMBER,
  image.PropertyKey.FOCAL_LENGTH,
  image.PropertyKey.GPS_LATITUDE,
  image.PropertyKey.GPS_LATITUDE_REF,
  image.PropertyKey.GPS_LONGITUDE,
  image.PropertyKey.GPS_LONGITUDE_REF,
];

interface Options {
  allowsMultipleSelection?: boolean;
  selectionLimit?: number;
  allowsEditing?: boolean;
  cameraType?: string;
  mediaTypes?: string[];
  videoMaxDuration?: number;
  quality?: number;
  exif?: boolean;
  base64?: boolean;
}
class Selection {
  public canceled: boolean = true;
  public assets: MediaAsset[] | null = null;
}
class MediaAsset {
  public uri: string;
  public fileName: string;
  public type: string = 'image';
  public width: number = 0;
  public height: number = 0;
  public fileSize: number = 0;
  public duration: number | null = null;
  public mimeType?: string;
  public base64?: string | null;
  public exif?: Record<string, string> | null;
  public assetId: string | null = null;

  constructor(uri: string) {
    this.fileName = extractFileName(uri);
    this.uri = uri;
  }
}

function extractFileName(uri: string): string {
  try {
    const name = new fileUri.FileUri(uri).name;
    if (name) {
      return name;
    }
  } catch {
    // Fall back to path parsing for non-standard URIs.
  }
  const parts = uri.split('/');
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

function detectMimeType(ext: string): string | undefined {
  if (!ext) {
    return undefined;
  }
  try {
    const id = utd.getUniformDataTypeByFilenameExtension(ext.toLowerCase());
    if (!id) {
      return undefined;
    }
    const descriptor = utd.getTypeDescriptor(id);
    if (descriptor && descriptor.mimeTypes && descriptor.mimeTypes.length > 0) {
      return descriptor.mimeTypes[0];
    }
  } catch {
    // Fall back to extension-based default below.
  }
  return undefined;
}

function isRotated90Or270(orientation: string | undefined): boolean {
  return (
    orientation === 'Right-top' ||
    orientation === 'Left-bottom' ||
    orientation === 'Left-top' ||
    orientation === 'Right-bottom' ||
    orientation === '5' ||
    orientation === '6' ||
    orientation === '7' ||
    orientation === '8'
  );
}

async function readExifProperties(source: image.ImageSource): Promise<Record<string, string>> {
  const exif: Record<string, string> = {};
  try {
    const props = await source.getImageProperties(EXIF_KEYS);
    for (const key of EXIF_KEYS) {
      const value = props[key];
      if (value !== null && value !== undefined && value !== '' && value !== 'default_exif_value') {
        exif[key] = value;
      }
    }
  } catch {
    // Ignore EXIF read failures on images without EXIF metadata.
  }
  return exif;
}

async function readAllBytes(fd: number, totalSize: number): Promise<Uint8Array> {
  if (totalSize <= 0) {
    return new Uint8Array(0);
  }
  const buffer = new ArrayBuffer(totalSize);
  let offset = 0;
  while (offset < totalSize) {
    const chunk = new ArrayBuffer(totalSize - offset);
    const readCount = await fs.read(fd, chunk, { offset: offset });
    if (readCount <= 0) {
      break;
    }
    new Uint8Array(buffer, offset, readCount).set(new Uint8Array(chunk, 0, readCount));
    offset += readCount;
  }
  if (offset !== totalSize) {
    throw new ExpoError('ERR_IMAGE_READ', 'Incomplete image read');
  }
  return new Uint8Array(buffer);
}

export class ImagePickerModule extends Module {
  private busy: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExponentImagePicker');
      const permissions = new ExpoPermissions(this.appContext);
      AsyncFunction('getCameraPermissionsAsync', async () => permissions.check('ohos.permission.CAMERA'));
      AsyncFunction('requestCameraPermissionsAsync', () => permissions.request(['ohos.permission.CAMERA']));
      // System picker grants access to selected items only.
      AsyncFunction('getMediaLibraryPermissionsAsync', async () => this.pickerAccess());
      AsyncFunction('requestMediaLibraryPermissionsAsync', async () => this.pickerAccess());
      AsyncFunction('launchCameraAsync', (args: Object[]) => this.launch(args[0] as Options, true));
      AsyncFunction('launchImageLibraryAsync', (args: Object[]) => this.launch(args[0] as Options, false));
      AsyncFunction('getPendingResultAsync', async (): Promise<null> => null);
    });
  }

  private pickerAccess(): ExpoPermission {
    const result = new ExpoPermission(canIUse('SystemCapability.FileManagement.PhotoAccessHelper.Core'), false);
    result.accessPrivileges = result.granted ? 'limited' : 'none';
    return result;
  }

  private async launch(options: Options, capture: boolean): Promise<Selection> {
    if (
      options?.quality !== undefined &&
      (!Number.isFinite(options.quality) || options.quality < 0 || options.quality > 1)
    ) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        "Invalid 'quality' value " + String(options.quality) + '. Provide a value between 0 and 1.'
      );
    }
    if (
      options?.videoMaxDuration !== undefined &&
      (!Number.isFinite(options.videoMaxDuration) || options.videoMaxDuration < 0)
    ) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        "Invalid 'videoMaxDuration' value " +
          String(options.videoMaxDuration) +
          '. Provide a non-negative number.'
      );
    }
    if (this.busy) throw new ExpoError('ERR_PICKER_BUSY', 'Another selection is open');
    this.busy = true;
    try {
      const result = new Selection();
      const rawTypes = options?.mediaTypes;
      const types = rawTypes && rawTypes.length > 0 ? rawTypes : ['images'];
      const video = types.includes('videos');
      const photo = types.includes('images') || !video;
      let uris: string[] = [];
      let capturedVideo = false;
      if (capture) {
        const kinds: cameraPicker.PickerMediaType[] = [];
        if (photo) kinds.push(cameraPicker.PickerMediaType.PHOTO);
        if (video) kinds.push(cameraPicker.PickerMediaType.VIDEO);
        const cameraPosition = options?.cameraType === 'front'
          ? camera.CameraPosition.CAMERA_POSITION_FRONT
          : camera.CameraPosition.CAMERA_POSITION_BACK;
        const videoDuration = options?.videoMaxDuration && options.videoMaxDuration > 0
          ? options.videoMaxDuration
          : undefined;
        const profile: cameraPicker.PickerProfile = videoDuration !== undefined
          ? { cameraPosition: cameraPosition, videoDuration: videoDuration }
          : { cameraPosition: cameraPosition };
        try {
          const picked = await cameraPicker.pick(this.context.ability, kinds, profile);
          if (picked.resultCode !== 0 || !picked.resultUri) return result;
          uris.push(picked.resultUri);
          capturedVideo = picked.mediaType === cameraPicker.PickerMediaType.VIDEO;
        } catch (error) {
          const err = error as BusinessError;
          throw new ExpoError('ERR_IMAGE_PICKER', err.message || 'Camera picker failed');
        }
      } else {
        const config = new photos.PhotoSelectOptions();
        const limit = options?.selectionLimit ?? 0;
        config.maxSelectNumber = options?.allowsMultipleSelection
          ? (limit > 0 ? Math.min(500, Math.floor(limit)) : 500)
          : 1;
        config.MIMEType = video && photo ? photos.PhotoViewMIMETypes.IMAGE_VIDEO_TYPE :
          video ? photos.PhotoViewMIMETypes.VIDEO_TYPE : photos.PhotoViewMIMETypes.IMAGE_TYPE;
        config.isEditSupported = !!options?.allowsEditing && !options?.allowsMultipleSelection;
        try {
          const selected = await new photos.PhotoViewPicker().select(config);
          uris = selected?.photoUris ?? [];
        } catch (error) {
          const err = error as BusinessError;
          throw new ExpoError('ERR_IMAGE_PICKER', err.message || 'Photo picker failed');
        }
      }
      if (!uris.length) return result;
      const assets: MediaAsset[] = [];
      for (const uri of uris) {
        assets.push(await this.read(uri, options, capturedVideo));
      }
      result.assets = assets;
      result.canceled = false;
      return result;
    } finally {
      this.busy = false;
    }
  }

  private async read(uri: string, options: Options | undefined, isVideoHint: boolean): Promise<MediaAsset> {
    const asset = new MediaAsset(uri);
    const ext = asset.fileName.match(new RegExp('\\.[A-Za-z0-9]+$'))?.[0] ?? '';
    asset.mimeType = detectMimeType(ext);
    const base64 = options?.base64 ?? false;
    const includeExif = options?.exif ?? false;
    const rawQuality = options?.quality;
    const shouldCompress = rawQuality !== undefined && Number.isFinite(rawQuality) && rawQuality >= 0 && rawQuality < 1;

    let path = this.context.ability.cacheDir + '/' + util.generateRandomUUID(true) + ext;
    const input = await fs.open(uri, fs.OpenMode.READ_ONLY);
    try {
      await fs.copyFile(input.fd, path);
    } catch (copyError) {
      await fs.unlink(path).catch(() => {});
      throw copyError as Error;
    } finally {
      await fs.close(input);
    }

    asset.fileSize = (await fs.stat(path)).size;
    asset.uri = fileUri.getUriFromPath(path);
    const isVideo = isVideoHint ||
      (asset.mimeType?.startsWith('video/') ?? false) ||
      new RegExp('\\.(mov|mp4|mkv|3gp|avi|webm)$', 'i').test(ext);

    const file = await fs.open(path, fs.OpenMode.READ_ONLY);
    try {
      if (isVideo) {
        asset.type = 'video';
        if (!asset.mimeType) {
          asset.mimeType = 'video/mp4';
        }
        const extractor = await media.createAVMetadataExtractor();
        try {
          extractor.fdSrc = { fd: file.fd, offset: 0, length: asset.fileSize };
          const metadata = await extractor.fetchMetadata();
          asset.width = Number(metadata.videoWidth ?? 0);
          asset.height = Number(metadata.videoHeight ?? 0);
          asset.duration = Number(metadata.duration ?? 0);
        } finally {
          await extractor.release();
        }
      } else {
        asset.type = 'image';
        if (!asset.mimeType) {
          asset.mimeType = 'image/jpeg';
        }
        const source = image.createImageSource(file.fd);
        try {
          const info = await source.getImageInfo();
          let orientation: string | undefined = undefined;
          try {
            orientation = await source.getImageProperty(image.PropertyKey.ORIENTATION);
          } catch {
            // Images without EXIF Orientation remain unrotated.
          }
          if (isRotated90Or270(orientation)) {
            asset.width = info.size.height;
            asset.height = info.size.width;
          } else {
            asset.width = info.size.width;
            asset.height = info.size.height;
          }
          if (includeExif) {
            asset.exif = await readExifProperties(source);
          }
          const isGif = asset.mimeType === 'image/gif' || ext.toLowerCase() === '.gif';
          if (shouldCompress && !isGif) {
            const packer = image.createImagePacker();
            try {
              const qualityPercent = Math.max(0, Math.min(100, Math.round((rawQuality ?? 1) * 100)));
              const packOptions: image.PackingOption = {
                format: 'image/jpeg',
                quality: qualityPercent,
                needsPackProperties: true,
              };
              const compressed = await packer.packToData(source, packOptions);
              const compressedPath = this.context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.jpg';
              const outFile = await fs.open(compressedPath, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
              try {
                await fs.write(outFile.fd, compressed);
              } catch (writeError) {
                await fs.close(outFile).catch(() => {});
                await fs.unlink(compressedPath).catch(() => {});
                throw writeError as Error;
              }
              await fs.close(outFile);
              await fs.unlink(path).catch(() => {});
              path = compressedPath;
              asset.uri = fileUri.getUriFromPath(compressedPath);
              asset.fileSize = compressed.byteLength;
              asset.mimeType = 'image/jpeg';
              if (base64) {
                asset.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(compressed));
              }
            } finally {
              await packer.release();
            }
          } else if (base64) {
            const bytes = await readAllBytes(file.fd, asset.fileSize);
            asset.base64 = await new util.Base64Helper().encodeToString(bytes);
          }
        } finally {
          await source.release();
        }
      }
      return asset;
    } catch (error) {
      await fs.unlink(path).catch(() => {});
      if (error instanceof ExpoError) {
        throw error;
      }
      throw new ExpoError('ERR_IMAGE_READ', (error as Error).message || 'Failed to read picked asset');
    } finally {
      await fs.close(file);
    }
  }
}
