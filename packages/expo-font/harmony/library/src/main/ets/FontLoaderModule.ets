import { util } from '@kit.ArkTS';
import { text } from '@kit.ArkGraphics2D';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface BundledFontEntry {
  fontFamily?: string;
  file?: string;
}

const BUNDLED_DIR = 'expo-fonts';
const BUNDLED_MANIFEST = BUNDLED_DIR + '/manifest.json';

export class FontLoaderModule extends Module {
  private bundled: Set<string> = new Set();
  private loaded: Set<string> = new Set();

  constructor(context: ExpoModuleContext) {
    super(context);
    this.registerBundledFonts(context);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoFontLoader');
      Function('getLoadedFonts', (): string[] => this.getAllLoadedFonts());
      AsyncFunction('unloadAsync', async (args: Object[]): Promise<null> => {
        const family = args[0];
        if (typeof family === 'string') {
          this.unload(family);
        }
        return null;
      });
      AsyncFunction('unloadAllAsync', async (): Promise<null> => {
        for (const family of Array.from(this.loaded)) this.unload(family);
        return null;
      });
      AsyncFunction('loadAsync', async (args: Object[]): Promise<null> => {
        const family = args[0] as string;
        const uri = args[1] as string;
        if (typeof family !== 'string' || !family.trim()) {
          throw new ExpoError('ERR_FONT_FAMILY', 'Expected a font family');
        }
        if (typeof uri !== 'string' || !uri.trim()) {
          throw new ExpoError('ERR_FONT_SOURCE', 'Expected a font family and local font file');
        }
        const path = this.resolveLocalPath(uri);
        if (!path.startsWith('/') || !(await this.isNonEmptyFile(path))) {
          throw new ExpoError('ERR_FONT_SOURCE', 'Font file not found');
        }
        if (!this.bundled.has(family) && !this.loaded.has(family)) {
          this.registerNativeFont(this.appContext, family, path);
          this.loaded.add(family);
        }
        return null;
      });
    });
  }

  private getAllLoadedFonts(): string[] {
    const names: Set<string> = new Set();
    this.bundled.forEach((family: string) => names.add(family));
    this.loaded.forEach((family: string) => names.add(family));
    return Array.from(names);
  }

  private resolveLocalPath(uri: string): string {
    if (!uri.startsWith('file://')) {
      return uri;
    }
    try {
      return new fileUri.FileUri(uri).path;
    } catch {
      throw new ExpoError('ERR_FONT_SOURCE', 'Invalid font file URI');
    }
  }

  private async isNonEmptyFile(path: string): Promise<boolean> {
    try {
      if (!(await fs.access(path))) {
        return false;
      }
      const stat = await fs.stat(path);
      return stat.isFile() && stat.size > 0;
    } catch {
      return false;
    }
  }

  private registerNativeFont(context: ExpoModuleContext, family: string, path: string): void {
    // Synchronously load into ArkGraphics2D global font collection so immediate
    // Canvas2D rendering (renderToImageAsync) sees the font without async lag.
    try {
      text.FontCollection.getGlobalInstance().loadFontSync(family, 'file://' + path);
    } catch (error) {
      console.warn('ExpoFontLoader loadFontSync(' + family + '): ' + (error as Error).message);
    }
    context.registerFont(family, path);
  }

  private registerBundledFonts(context: ExpoModuleContext): void {
    const resources = context.ability.resourceManager;
    let rawManifest: Uint8Array;
    try {
      rawManifest = resources.getRawFileContentSync(BUNDLED_MANIFEST);
    } catch {
      return;
    }
    let entries: BundledFontEntry[];
    try {
      const textContent = util.TextDecoder.create('utf-8').decodeToString(rawManifest);
      const parsed = JSON.parse(textContent) as Object;
      if (!Array.isArray(parsed)) {
        return;
      }
      entries = parsed as BundledFontEntry[];
    } catch (error) {
      console.warn('ExpoFontLoader failed to parse bundled font manifest: ' + (error as Error).message);
      return;
    }
    const targetDir = context.ability.filesDir + '/' + BUNDLED_DIR;
    try {
      if (!fs.accessSync(targetDir)) {
        fs.mkdirSync(targetDir);
      }
    } catch (error) {
      console.warn('ExpoFontLoader failed to prepare bundled fonts directory: ' + (error as Error).message);
      return;
    }
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry || typeof entry.fontFamily !== 'string' || typeof entry.file !== 'string') {
        continue;
      }
      const family = entry.fontFamily.trim();
      const fileName = entry.file.trim();
      if (!family || !fileName || fileName.includes('/') || fileName.includes('\\') || fileName.includes('..')) {
        continue;
      }
      try {
        const fontBytes = resources.getRawFileContentSync(BUNDLED_DIR + '/' + fileName);
        if (fontBytes.byteLength === 0) {
          continue;
        }
        const destPath = targetDir + '/' + fileName;
        let needsWrite = true;
        if (fs.accessSync(destPath)) {
          const stat = fs.statSync(destPath);
          if (stat.isFile() && stat.size === fontBytes.byteLength) {
            needsWrite = false;
          }
        }
        if (needsWrite) {
          const file = fs.openSync(destPath, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
          try {
            const buffer = fontBytes.buffer.slice(
              fontBytes.byteOffset,
              fontBytes.byteOffset + fontBytes.byteLength
            );
            fs.writeSync(file.fd, buffer);
          } finally {
            fs.closeSync(file);
          }
        }
        this.registerNativeFont(context, family, destPath);
        this.bundled.add(family);
      } catch (error) {
        console.warn('ExpoFontLoader failed to register bundled font ' + family + ': ' + (error as Error).message);
      }
    }
  }

  private unload(family: string): void {
    // Do not discard aliases registered by other modules, the host, or build-time bundling.
    if (!this.loaded.has(family)) return;
    // Leave the family registered on failure so callers can retry.
    text.FontCollection.getGlobalInstance().unloadFontSync(family);
    this.loaded.delete(family);
  }
}
