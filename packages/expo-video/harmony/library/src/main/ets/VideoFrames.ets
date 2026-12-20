import { media } from '@kit.MediaKit';
import { fileIo as fs } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { ExpoError, ExpoModuleContext, rawAssetPath } from '@expo-rnoh/expo-modules-core';

export async function frameAt(context: ExpoModuleContext, uri: string, timeMs: number): Promise<image.PixelMap> {
  if (/^https?:\/\//i.test(uri)) {
    throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Remote video URLs are not supported for thumbnail extraction on HarmonyOS');
  }
  const generator = await media.createAVImageGenerator();
  let file: fs.File | undefined = undefined;
  let raw: string = '';
  try {
    if (/^(asset:|rawfile:|resource:)/.test(uri)) {
      raw = rawAssetPath(uri);
      const fd = context.ability.resourceManager.getRawFdSync(raw);
      generator.fdSrc = {fd: fd.fd, offset: fd.offset, length: fd.length};
    } else {
      file = fs.openSync(uri, fs.OpenMode.READ_ONLY);
      const size = fs.statSync(file.fd).size;
      if (size <= 0) {
        throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Video file is empty');
      }
      generator.fdSrc = {fd: file.fd, offset: 0, length: size};
    }
    const options: media.PixelMapParams = {};
    return await generator.fetchFrameByTime(Math.round(timeMs * 1000), media.AVImageQueryOptions.AV_IMAGE_QUERY_CLOSEST, options);
  } finally {
    try {
      await generator.release();
    } catch (releaseError) {
      console.warn((releaseError as Error).message);
    }
    if (file) {
      try {
        fs.closeSync(file);
      } catch (closeError) {
        console.warn((closeError as Error).message);
      }
    }
    if (raw) {
      try {
        context.ability.resourceManager.closeRawFdSync(raw);
      } catch (rawError) {
        console.warn((rawError as Error).message);
      }
    }
  }
}
