import { util } from '@kit.ArkTS';
import { display, LengthMetricsUnit } from '@kit.ArkUI';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface RenderOptions {
  fontFamily?: string;
  size?: number;
  lineHeight?: number;
  color?: number;
}

class RenderResult {
  public uri: string;
  public width: number;
  public height: number;
  public scale: number;

  constructor(path: string, width: number, height: number, scale: number) {
    this.uri = fileUri.getUriFromPath(path);
    this.width = width / scale;
    this.height = height / scale;
    this.scale = scale;
  }
}

function canvas(width: number, height: number, font: string): OffscreenCanvasRenderingContext2D {
  const settings = new RenderingContextSettings(true);
  const result = new OffscreenCanvasRenderingContext2D(width, height, settings, LengthMetricsUnit.PX);
  result.font = font;
  result.textBaseline = 'alphabetic';
  return result;
}

function rgba(color: number): string {
  const alpha = (color >>> 24) / 255;
  return 'rgba(' + ((color >>> 16) & 255) + ',' + ((color >>> 8) & 255) + ',' + (color & 255) + ',' + alpha + ')';
}

export class FontUtilsModule extends ExpoModule {
  public name: string = 'ExpoFontUtils';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('renderToImageAsync', (args: Object[]) => {
      return this.render(args[0] as string, args[1] as RenderOptions);
    });
  }

  private async render(text: string, options: RenderOptions): Promise<RenderResult> {
    const scale = display.getDefaultDisplaySync().densityPixels;
    const size = (options.size ?? 24) * scale;
    if (!text) throw new ExpoError('ERR_FONT_RENDER_EMPTY', 'Expected non-empty text');
    if (!Number.isFinite(size) || size <= 0 || (options.lineHeight !== undefined &&
      (!Number.isFinite(options.lineHeight) || options.lineHeight <= 0))) {
      throw new ExpoError('ERR_FONT_RENDER_OPTIONS', 'Expected positive font size and line height');
    }
    if (text.length > 100000) throw new ExpoError('ERR_FONT_RENDER_TOO_LARGE', 'Text is too long');
    const font = String(size) + 'px ' + (options.fontFamily || 'sans-serif');
    const metrics = canvas(1, 1, font).measureText(text);
    const ascent = metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent || size;
    const descent = metrics.fontBoundingBoxDescent || metrics.actualBoundingBoxDescent || 0;
    const width = Math.ceil(metrics.width);
    const height = options.lineHeight === undefined
      ? Math.ceil(ascent + descent)
      : Math.floor(options.lineHeight * scale);
    if (!Number.isFinite(width * height) || width < 1 || height < 1 || width * height > 16777216) {
      throw new ExpoError('ERR_FONT_RENDER_TOO_LARGE', 'Invalid image dimensions');
    }
    const surface = canvas(width, height, font);
    surface.fillStyle = rgba(options.color ?? 0xff000000);
    const baseline = options.lineHeight === undefined ? ascent : (height + ascent - descent) / 2;
    surface.fillText(text, 0, baseline);
    const path = this.context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.png';
    const pixels = surface.getPixelMap(0, 0, width, height);
    const packer = image.createImagePacker();
    try {
      const data = await packer.packToData(pixels, { format: 'image/png', quality: 100 });
      const file = await fs.open(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
      try {
        if (await fs.write(file.fd, data) !== data.byteLength) {
          throw new ExpoError('ERR_FONT_RENDER', 'Incomplete image write');
        }
      } finally {
        await fs.close(file);
      }
    } catch (error) {
      if (await fs.access(path)) {
        await fs.unlink(path);
      }
      throw error as Error;
    } finally {
      await packer.release();
      await pixels.release();
    }
    return new RenderResult(path, width, height, scale);
  }
}
