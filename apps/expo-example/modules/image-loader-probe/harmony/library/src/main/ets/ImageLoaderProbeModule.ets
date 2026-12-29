import { util } from '@kit.ArkTS';
import { fileIo } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { ImageLoaderService as ImageLoaderInterface, ImageLoaderResultListener } from '@expo-rnoh/expo-image-loader';
import {
  AsyncFunction,
  ExpoError as ExpoModuleError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { fileUri } from '@kit.CoreFileKit';

const FIXTURE = 'image-loader-fixture.png';
const REMOTE_PNG = 'https://reactnative.dev/img/tiny_logo.png';

interface ProbeOutput {
  message: string;
  preview?: string;
}

class PromiseResultListener implements ImageLoaderResultListener {
  private readonly resolve: (pixel: image.PixelMap) => void;
  private readonly reject: (cause: Error) => void;

  constructor(resolve: (pixel: image.PixelMap) => void, reject: (cause: Error) => void) {
    this.resolve = resolve;
    this.reject = reject;
  }

  public onSuccess(pixel: image.PixelMap): void {
    this.resolve(pixel);
  }

  public onFailure(cause: Error): void {
    this.reject(cause);
  }
}

async function load(
  loader: ImageLoaderInterface, uri: string, isEditing: boolean, usesCallback: boolean
): Promise<image.PixelMap> {
  if (!usesCallback) {
    return isEditing ? loader.loadImageForManipulationFromURL(uri) : loader.loadImageForDisplayFromURL(uri);
  }

  return new Promise<image.PixelMap>((resolve, reject): void => {
    const listener = new PromiseResultListener(resolve, reject);
    if (isEditing) {
      loader.loadImageForManipulationFromURL(uri, listener);
    } else {
      loader.loadImageForDisplayFromURL(uri, listener);
    }
  });
}

async function encodePreview(pixel: image.PixelMap): Promise<string> {
  const packer = image.createImagePacker();
  try {
    const data = await packer.packToData(pixel, { format: 'image/png', quality: 100 });
    return `data:image/png;base64,${new util.Base64Helper().encodeToStringSync(new Uint8Array(data))}`;
  } finally {
    await packer.release();
  }
}

async function verifyPixels(pixel: image.PixelMap, includePreview: boolean = false): Promise<string | undefined> {
  try {
    const info = await pixel.getImageInfo();
    if (info.size.width !== 3 || info.size.height !== 2 || !pixel.isEditable) {
      throw new Error(`预期可编辑 3×2，实际 ${info.size.width}×${info.size.height}，` +
        `editable=${pixel.isEditable}`);
    }

    const data = new ArrayBuffer(pixel.getPixelBytesNumber());
    await pixel.readPixelsToBuffer(data);
    const bytes = new Uint8Array(data);
    const isBgra = info.pixelFormat === image.PixelMapFormat.BGRA_8888;
    const red = isBgra ? bytes[2] : bytes[0];
    const green = bytes[1];
    const blue = isBgra ? bytes[0] : bytes[2];
    const alpha = bytes[3];
    if (red !== 255 || green !== 0 || blue !== 0 || alpha !== 255) {
      throw new Error(`首像素 RGBA 实际为 ${red},${green},${blue},${alpha} (format=${info.pixelFormat})`);
    }
    return includePreview ? await encodePreview(pixel) : undefined;
  } finally {
    await pixel.release();
  }
}

async function verifyRemoteImage(loader: ImageLoaderInterface): Promise<ProbeOutput> {
  const displayPixel = await loader.loadImageForDisplayFromURL(REMOTE_PNG);
  let displaySize = '';
  let preview = '';
  try {
    const info = await displayPixel.getImageInfo();
    if (info.size.width <= 0 || info.size.height <= 0 || !displayPixel.isEditable) {
      throw new Error(`展示接口返回异常图像：${info.size.width}×${info.size.height}，editable=${displayPixel.isEditable}`);
    }
    displaySize = `${info.size.width}×${info.size.height}`;
    preview = await encodePreview(displayPixel);
  } finally {
    await displayPixel.release();
  }

  const editPixel = await loader.loadImageForManipulationFromURL(REMOTE_PNG);
  let editSize = '';
  try {
    const info = await editPixel.getImageInfo();
    if (info.size.width <= 0 || info.size.height <= 0 || !editPixel.isEditable) {
      throw new Error(`编辑接口返回异常图像：${info.size.width}×${info.size.height}，editable=${editPixel.isEditable}`);
    }
    editSize = `${info.size.width}×${info.size.height}`;
  } finally {
    await editPixel.release();
  }

  return {
    message: `HTTPS 远程图片解码成功：展示=${displaySize}，编辑=${editSize}。`,
    preview,
  };
}

async function verifyIndependentCopies(loader: ImageLoaderInterface, uri: string): Promise<void> {
  const first = await loader.loadImageForManipulationFromURL(uri);
  try {
    const second = await loader.loadImageForManipulationFromURL(uri);
    try {
      const before = await first.getImageInfo();
      if (before.size.width !== 3 || before.size.height !== 2) {
        throw new Error(`缩放前尺寸异常：${before.size.width}×${before.size.height}`);
      }
      await first.scale(2, 2);
      const resized = await first.getImageInfo();
      const original = await second.getImageInfo();
      if (resized.size.width !== 6 || resized.size.height !== 4 ||
          original.size.width !== 3 || original.size.height !== 2) {
        throw new Error(`缩放后两份图片：${resized.size.width}×${resized.size.height}，` +
          `${original.size.width}×${original.size.height}`);
      }
    } finally {
      await second.release();
    }
  } finally {
    await first.release();
  }
}

async function verifyRejection(loader: ImageLoaderInterface, uri: string, isEditing: boolean): Promise<void> {
  let pixel: image.PixelMap;
  try {
    pixel = await load(loader, uri, isEditing, isEditing);
  } catch (error) {
    if (error instanceof ExpoModuleError && error.code === 'ERR_IMAGE_LOADER') {
      return;
    }
    throw new Error(`${uri || '空 URI'}：预期 ERR_IMAGE_LOADER，实际 ${String(error)}`);
  }
  await pixel.release();
  throw new Error(`${uri || '空 URI'} 意外解码成功。`);
}

function serializeOutput(output: ProbeOutput): string {
  return JSON.stringify(output);
}

export class ImageLoaderProbeModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoExampleImageLoaderProbe');
      AsyncFunction('runCase', (args: Object[]): Promise<string> => {
        return this.runCase(args[0] as string);
      });
    });
  }

  private async runCase(id: string): Promise<string> {
    const loader = new ImageLoaderInterface(this.context);
    switch (id) {
      case 'F-01-001':
      case 'F-01-002': {
        const bytes = await this.context.ability.resourceManager.getRawFileContent(FIXTURE);
        const uri = `data:image/png;base64,${new util.Base64Helper().encodeToStringSync(bytes)}`;
        const usesCallback = id === 'F-01-002';
        const preview = await verifyPixels(await load(loader, uri, false, usesCallback), true);
        await verifyPixels(await load(loader, uri, true, usesCallback));
        return serializeOutput({
          message: '展示和编辑接口均返回可编辑的 3×2 图片，首像素 RGBA 为 255,0,0,255。',
          preview,
        });
      }
      case 'F-02-001': {
        const preview = await verifyPixels(await loader.loadImageForDisplayFromURL(`rawfile://${FIXTURE}`), true);
        await verifyPixels(await loader.loadImageForDisplayFromURL(FIXTURE));
        await verifyPixels(await loader.loadImageForDisplayFromURL(`asset://${FIXTURE}`));
        return serializeOutput({
          message: 'rawfile://、相对资源名与 asset:// 均解码为预期尺寸和像素。',
          preview,
        });
      }
      case 'F-02-002': {
        await this.verifyLocalFiles(loader);
        return serializeOutput({
          message: '沙箱绝对路径与 file:// URI 均解码为预期尺寸和像素。',
        });
      }
      case 'F-02-003': {
        return serializeOutput(await verifyRemoteImage(loader));
      }
      case 'F-03-001': {
        await verifyIndependentCopies(loader, `rawfile://${FIXTURE}`);
        return serializeOutput({
          message: '第一份缩放为 6×4，第二份保持 3×2。',
        });
      }
      case 'F-04-001': {
        for (const uri of ['', 'data:image/png;base64,AAAA', 'content://unsupported', 'rawfile://../invalid.png']) {
          await verifyRejection(loader, uri, false);
          await verifyRejection(loader, uri, true);
        }
        return serializeOutput({
          message: '四种无效输入在展示 Promise 和编辑回调中均返回 ERR_IMAGE_LOADER。',
        });
      }
      default:
        throw new Error(`未知图片加载用例：${id}`);
    }
  }

  private async verifyLocalFiles(loader: ImageLoaderInterface): Promise<void> {
    const bytes = await this.context.ability.resourceManager.getRawFileContent(FIXTURE);
    const path = `${this.context.ability.tempDir}/image-loader-${util.generateRandomUUID()}.png`;
    const mode = fileIo.OpenMode.CREATE | fileIo.OpenMode.READ_WRITE | fileIo.OpenMode.TRUNC;
    const file = await fileIo.open(path, mode);
    try {
      try {
        let offset = 0;
        while (offset < bytes.byteLength) {
          const data = bytes.buffer.slice(bytes.byteOffset + offset, bytes.byteOffset + bytes.byteLength);
          const written = await fileIo.write(file.fd, data);
          if (written <= 0) {
            throw new Error('写入 PNG 测试文件失败。');
          }
          offset += written;
        }
      } finally {
        await fileIo.close(file);
      }
      await verifyPixels(await loader.loadImageForDisplayFromURL(path));
      await verifyPixels(await loader.loadImageForDisplayFromURL(fileUri.getUriFromPath(path)));
    } finally {
      try {
        await fileIo.unlink(path);
      } catch {
        // Ignore cleanup failure when temp file was already removed.
      }
    }
  }
}
