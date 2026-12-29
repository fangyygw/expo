import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { media } from '@kit.MediaKit';
import { http } from '@kit.NetworkKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  rawAssetPath,
} from '@expo-rnoh/expo-modules-core';
import { frameAt } from '@expo-rnoh/expo-video';
import { SavedImage } from '@expo-rnoh/expo-image-loader';

interface Options {
  time?: number;
  quality?: number;
  headers?: Record<string, string>;
}

interface VideoMeta {
  durationMs: number;
  orientation: number;
}

function isHttpUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

function isRawAssetUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('asset:') || lower.startsWith('rawfile:') || lower.startsWith('resource:');
}

function ensureThumbDir(context: ExpoModuleContext): string {
  const dir = context.ability.cacheDir + '/VideoThumbnails';
  try {
    if (!fs.accessSync(dir)) {
      fs.mkdirSync(dir, true);
    }
  } catch (_err) {
    try {
      fs.mkdirSync(dir, true);
    } catch (_mkdirErr) {
      // Directory may already exist.
    }
  }
  return dir;
}

function extractUrlExtension(uri: string): string {
  const hashIdx = uri.indexOf('#');
  const noHash = hashIdx >= 0 ? uri.substring(0, hashIdx) : uri;
  const queryIdx = noHash.indexOf('?');
  const clean = queryIdx >= 0 ? noHash.substring(0, queryIdx) : noHash;
  const match = clean.match(new RegExp('\\.(mp4|mov|mkv|webm|avi|3gp|m4v)$', 'i'));
  return match ? match[0].toLowerCase() : '.mp4';
}

function normalizeLocalUri(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.startsWith('file:///')) {
    const raw = uri.substring(7);
    try {
      return decodeURIComponent(raw);
    } catch (_error) {
      return raw;
    }
  }
  if (lower.startsWith('file://') && !lower.startsWith('file://media/') && !lower.startsWith('file://docs/')) {
    try {
      return new fileUri.FileUri(uri).path;
    } catch (_error) {
      const stripped = uri.substring(7);
      try {
        return decodeURIComponent(stripped);
      } catch (_decodeErr) {
        return stripped;
      }
    }
  }
  return uri;
}

function parseFiniteNonNeg(raw: string | undefined): number {
  if (!raw) {
    return 0;
  }
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

async function readLocalMetadata(context: ExpoModuleContext, uri: string): Promise<VideoMeta> {
  const meta: VideoMeta = { durationMs: 0, orientation: 0 };
  if (!canIUse('SystemCapability.Multimedia.Media.AVMetadataExtractor')) {
    return meta;
  }
  let extractor: media.AVMetadataExtractor | undefined = undefined;
  let file: fs.File | undefined = undefined;
  let rawPath: string = '';
  try {
    extractor = await media.createAVMetadataExtractor();
    if (isRawAssetUri(uri)) {
      rawPath = rawAssetPath(uri);
      const fd = context.ability.resourceManager.getRawFdSync(rawPath);
      extractor.fdSrc = { fd: fd.fd, offset: fd.offset, length: fd.length };
    } else {
      file = fs.openSync(uri, fs.OpenMode.READ_ONLY);
      const stat = fs.statSync(file.fd);
      if (!stat.isFile()) {
        throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Video source is not a regular file');
      }
      if (stat.size <= 0) {
        throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Video file is empty');
      }
      extractor.fdSrc = { fd: file.fd, offset: 0, length: stat.size };
    }
    const info = await extractor.fetchMetadata();
    meta.durationMs = parseFiniteNonNeg(info.duration);
    meta.orientation = Math.round(parseFiniteNonNeg(info.videoOrientation)) % 360;
    return meta;
  } catch (err) {
    if (err instanceof ExpoError) {
      throw err;
    }
    return meta;
  } finally {
    if (extractor) {
      try {
        await extractor.release();
      } catch (_err) {
        // Ignore release error.
      }
    }
    if (file) {
      try {
        fs.closeSync(file);
      } catch (_err) {
        // Ignore close error.
      }
    }
    if (rawPath) {
      try {
        context.ability.resourceManager.closeRawFdSync(rawPath);
      } catch (_err) {
        // Ignore closeRawFd error.
      }
    }
  }
}

async function fetchRemoteFrameDirect(
  uri: string,
  timeMs: number,
  headers?: Record<string, string>
): Promise<image.PixelMap | null> {
  if (!canIUse('SystemCapability.Multimedia.Media.AVMetadataExtractor')) {
    return null;
  }
  let extractor: media.AVMetadataExtractor | undefined = undefined;
  try {
    extractor = await media.createAVMetadataExtractor();
    extractor.setUrlSource(uri, headers);
    const info = await extractor.fetchMetadata();
    const durationMs = parseFiniteNonNeg(info.duration);
    const clampedMs = durationMs > 0 ? Math.min(timeMs, durationMs) : timeMs;
    const orientation = Math.round(parseFiniteNonNeg(info.videoOrientation)) % 360;
    const map = await extractor.fetchFrameByTime(
      Math.round(clampedMs * 1000),
      media.AVImageQueryOptions.AV_IMAGE_QUERY_CLOSEST,
      {}
    );
    if (orientation === 90 || orientation === 180 || orientation === 270) {
      await map.rotate(orientation);
    }
    return map;
  } catch (_err) {
    return null;
  } finally {
    if (extractor) {
      try {
        await extractor.release();
      } catch (_releaseErr) {
        // Ignore release error.
      }
    }
  }
}

async function downloadRemoteVideo(
  context: ExpoModuleContext,
  uri: string,
  headers?: Record<string, string>
): Promise<string> {
  const request = http.createHttp();
  let payload: ArrayBuffer;
  try {
    const response = await request.request(uri, {
      header: headers,
      expectDataType: http.HttpDataType.ARRAY_BUFFER,
      maxLimit: 50 * 1024 * 1024,
    });
    if (response.responseCode < 200 || response.responseCode >= 300) {
      throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'HTTP status ' + String(response.responseCode));
    }
    const result = response.result as ArrayBuffer;
    if (!(result instanceof ArrayBuffer) || result.byteLength === 0) {
      throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Empty remote video response');
    }
    payload = result;
  } finally {
    request.destroy();
  }

  const ext = extractUrlExtension(uri);
  const tempPath = ensureThumbDir(context) + '/src-' + util.generateRandomUUID(true) + ext;
  const mode = fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC;
  const file = await fs.open(tempPath, mode);
  let wrote = false;
  try {
    let offset = 0;
    while (offset < payload.byteLength) {
      const chunk = offset === 0 ? payload : payload.slice(offset);
      const written = await fs.write(file.fd, chunk);
      if (written <= 0) {
        throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Failed to write remote video file');
      }
      offset += written;
    }
    wrote = true;
  } finally {
    try {
      await fs.close(file);
    } catch (closeError) {
      console.warn((closeError as Error).message);
    }
    if (!wrote) {
      try {
        await fs.unlink(tempPath);
      } catch (_unlinkError) {
        // Ignore cleanup failure for incomplete file.
      }
    }
  }
  return tempPath;
}

async function saveThumbnailJpeg(
  context: ExpoModuleContext,
  map: image.PixelMap,
  quality: number
): Promise<SavedImage> {
  const packer = image.createImagePacker();
  try {
    const size = (await map.getImageInfo()).size;
    const bufferSize = Math.max(25 * 1024 * 1024, size.width * size.height * 4 + 1024 * 1024);
    const bytes = await packer.packToData(map, {
      format: 'image/jpeg',
      quality: Math.round(quality * 100),
      bufferSize: bufferSize,
    });
    const outPath = ensureThumbDir(context) + '/' + util.generateRandomUUID(true) + '.jpg';
    const mode = fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC;
    const file = await fs.open(outPath, mode);
    let wrote = false;
    try {
      let offset = 0;
      while (offset < bytes.byteLength) {
        const chunk = offset === 0 ? bytes : bytes.slice(offset);
        const written = await fs.write(file.fd, chunk);
        if (written <= 0) {
          throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Failed to write thumbnail file');
        }
        offset += written;
      }
      wrote = true;
      return new SavedImage(outPath, size);
    } finally {
      try {
        await fs.close(file);
      } catch (closeError) {
        console.warn((closeError as Error).message);
      }
      if (!wrote) {
        try {
          await fs.unlink(outPath);
        } catch (_unlinkErr) {
          // Ignore cleanup failure.
        }
      }
    }
  } finally {
    try {
      await packer.release();
    } catch (releaseError) {
      console.warn((releaseError as Error).message);
    }
  }
}

export class VideoThumbnailsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoVideoThumbnails');
      AsyncFunction('getThumbnail', async (args: Object[]) => {
        if (!canIUse('SystemCapability.Multimedia.Media.AVImageGenerator')) {
          throw new ExpoError(
            'ERR_VIDEO_THUMBNAIL_UNAVAILABLE',
            'Video thumbnail extraction is not available on this device'
          );
        }
        const rawUri = typeof args[0] === 'string' ? (args[0] as string) : '';
        if (!rawUri) {
          throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Video source URI is required');
        }
        const options: Options = (args[1] as Options | undefined) ?? {};
        const time = options.time ?? 0;
        const quality = options.quality ?? 1;
        if (!Number.isFinite(time) || time < 0) {
          throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Invalid time option');
        }
        if (!Number.isFinite(quality) || quality < 0 || quality > 1) {
          throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Invalid quality option');
        }

        let tempPath: string | undefined = undefined;
        try {
          let map: image.PixelMap | null = null;
          let targetUri: string = rawUri;
          if (isHttpUri(rawUri)) {
            map = await fetchRemoteFrameDirect(rawUri, time, options.headers);
            if (map === null) {
              tempPath = await downloadRemoteVideo(context, rawUri, options.headers);
              targetUri = tempPath;
            }
          } else {
            targetUri = normalizeLocalUri(rawUri);
          }
          if (map === null) {
            const meta = await readLocalMetadata(context, targetUri);
            const clampedTime = meta.durationMs > 0 ? Math.min(time, meta.durationMs) : time;
            map = await frameAt(context, targetUri, clampedTime);
            if (meta.orientation === 90 || meta.orientation === 180 || meta.orientation === 270) {
              try {
                await map.rotate(meta.orientation);
              } catch (rotErr) {
                await map.release().catch(() => {});
                throw rotErr as Error;
              }
            }
          }
          try {
            return await saveThumbnailJpeg(context, map, quality);
          } finally {
            try {
              await map.release();
            } catch (releaseError) {
              console.warn((releaseError as Error).message);
            }
          }
        } catch (error) {
          if (error instanceof ExpoError) {
            throw error;
          }
          throw new ExpoError('ERR_VIDEO_THUMBNAIL', (error as Error).message || 'Failed to generate video thumbnail');
        } finally {
          if (tempPath) {
            try {
              await fs.unlink(tempPath);
            } catch (unlinkError) {
              console.warn((unlinkError as Error).message);
            }
          }
        }
      });
    });
  }
}
