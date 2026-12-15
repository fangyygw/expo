import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class FontLoaderModule extends ExpoModule {
  public name: string = 'ExpoFontLoader';
  private loaded: Set<string> = new Set();

  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('getLoadedFonts', () => Array.from(this.loaded));
    this.methods.set('loadAsync', async (args: Object[]): Promise<null> => {
      const family = args[0] as string;
      const uri = args[1] as string;
      if (typeof family !== 'string' || !family.trim()) {
        throw new ExpoError('ERR_FONT_FAMILY', 'Expected a font family');
      }
      if (typeof uri !== 'string') {
        throw new ExpoError('ERR_FONT_SOURCE', 'Expected a font family and local font file');
      }
      const path = uri.startsWith('file://') ? new fileUri.FileUri(uri).path : uri;
      if (!path.startsWith('/') || !(await fs.access(path)) || (await fs.stat(path)).size === 0) {
        throw new ExpoError('ERR_FONT_SOURCE', 'Font file not found');
      }
      if (!this.loaded.has(family)) {
        context.registerFont(family, path);
        this.loaded.add(family);
      }
      return null;
    });
  }
}
