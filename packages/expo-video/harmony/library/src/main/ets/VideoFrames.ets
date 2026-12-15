import { media } from '@kit.MediaKit';
import { fileIo as fs } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { ExpoModuleContext, rawAssetPath } from '@expo-rnoh/expo-modules-core';

export async function frameAt(context: ExpoModuleContext, uri: string, timeMs: number): Promise<image.PixelMap> {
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
      generator.fdSrc = {fd: file.fd, offset: 0, length: fs.statSync(file.fd).size};
    }
    const options: media.PixelMapParams = {};
    return await generator.fetchFrameByTime(Math.round(timeMs * 1000), media.AVImageQueryOptions.AV_IMAGE_QUERY_CLOSEST, options);
  } finally {
    await generator.release();
    if (file) fs.closeSync(file);
    if (raw) context.ability.resourceManager.closeRawFdSync(raw);
  }
}
