import { util } from '@kit.ArkTS';
import { display, LengthMetricsUnit } from '@kit.ArkUI';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface RenderOptions {
  fontFamily?: string;
  size?: number;
  lineHeight?: number;
  color?: number;
}

class DefaultRenderOptions implements RenderOptions {}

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

function getDisplayScale(): number {
  try {
    const density = display.getDefaultDisplaySync().densityPixels;
    if (Number.isFinite(density) && density > 0) {
      return density;
    }
  } catch {
    // Fall back to 1x scale when display metrics are unavailable.
  }
  return 1;
}

function formatFontFamily(fontFamily?: string): string {
  const trimmed = typeof fontFamily === 'string' ? fontFamily.trim() : '';
  if (!trimmed) {
    return 'sans-serif';
  }
  if (trimmed.includes(',')) {
    return trimmed;
  }
  const hasWhitespace = trimmed.includes(' ') || trimmed.includes('\t');
  const hasQuotes = trimmed.includes('"') || trimmed.includes("'");
  if (!hasWhitespace && !hasQuotes) {
    return trimmed;
  }
  const isDoubleQuoted = trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"');
  const isSingleQuoted = trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'");
  const unquoted = isDoubleQuoted || isSingleQuoted
    ? trimmed.substring(1, trimmed.length - 1)
    : trimmed;
  const escaped = unquoted.split('\\').join('\\\\').split('"').join('\\"');
  return '"' + escaped + '"';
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

export class FontUtilsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoFontUtils');
      AsyncFunction('renderToImageAsync', (args: Object[]) => {
        const textValue = typeof args[0] === 'string' ? args[0] : '';
        const rawOptions = args[1] as RenderOptions | null | undefined;
        const options: RenderOptions = rawOptions ? rawOptions : new DefaultRenderOptions();
        return this.render(textValue, options);
      });
    });
  }

  private async render(text: string, options: RenderOptions): Promise<RenderResult> {
    const scale = getDisplayScale();
    const size = (options.size ?? 24) * scale;
    if (!text) throw new ExpoError('ERR_FONT_RENDER_EMPTY', 'Expected non-empty text');
    if (!Number.isFinite(size) || size <= 0 || (options.lineHeight !== undefined &&
      (!Number.isFinite(options.lineHeight) || options.lineHeight <= 0))) {
      throw new ExpoError('ERR_FONT_RENDER_OPTIONS', 'Expected positive font size and line height');
    }
    if (text.length > 100000) throw new ExpoError('ERR_FONT_RENDER_TOO_LARGE', 'Text is too long');
    const font = String(size) + 'px ' + formatFontFamily(options.fontFamily);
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
