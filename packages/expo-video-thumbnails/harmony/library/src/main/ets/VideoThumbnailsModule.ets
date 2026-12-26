import { util } from '@kit.ArkTS';
import { fileIo as fs } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name
} from '@expo-rnoh/expo-modules-core';
import { frameAt } from '@expo-rnoh/expo-video';
import { ImageLoader } from '@expo-rnoh/expo-image-loader';

interface Options {
  time?: number;
  quality?: number;
  headers?: Record<string, string>;
}

function isHttpUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

function normalizeLocalUri(uri: string): string {
  if (uri.startsWith('file:///')) {
    try {
      return decodeURIComponent(uri.substring(7));
    } catch (error) {
      return uri.substring(7);
    }
  }
  return uri;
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
      expectDataType: http.HttpDataType.ARRAY_BUFFER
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

  const tempPath = context.ability.cacheDir + '/video-thumb-' + util.generateRandomUUID(true) + '.mp4';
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
      } catch (unlinkError) {
        // Ignore cleanup failure for incomplete file.
      }
    }
  }
  return tempPath;
}

export class VideoThumbnailsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoVideoThumbnails');
      AsyncFunction('getThumbnail', async (args: Object[]) => {
        const rawUri = (args[0] as string | undefined) ?? '';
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
          let targetUri: string;
          if (isHttpUri(rawUri)) {
            tempPath = await downloadRemoteVideo(context, rawUri, options.headers);
            targetUri = tempPath;
          } else {
            targetUri = normalizeLocalUri(rawUri);
          }
          const map = await frameAt(context, targetUri, time);
          try {
            return await ImageLoader.save(context, map, { format: 'jpeg', compress: quality });
          } finally {
            try {
              await map.release();
            } catch (releaseError) {
              console.warn((releaseError as Error).message);
            }
          }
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
