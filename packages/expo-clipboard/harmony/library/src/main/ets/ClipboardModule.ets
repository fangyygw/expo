import { util } from '@kit.ArkTS';
import { BusinessError, pasteboard } from '@kit.BasicServicesKit';
import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoModuleContext,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

class Change {
  public contentTypes: string[] = [];
}

class ClipboardImage {
  public data: string;
  public size: image.Size;

  constructor(data: string, size: image.Size) {
    this.data = data;
    this.size = size;
  }
}

interface ImageOptions {
  format: string;
  jpegQuality?: number;
}

export class ClipboardModule extends Module {
  private board: pasteboard.SystemPasteboard = pasteboard.getSystemPasteboard();
  private permissions: ExpoPermissions;
  private subscribed: boolean = false;
  private isForeground: boolean = true;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.permissions = new ExpoPermissions(context);
  }

  private changed = (): void => {
    if (!this.isForeground) {
      return;
    }
    const change = new Change();
    if (this.safeHasDataType(pasteboard.MIMETYPE_TEXT_PLAIN)) {
      change.contentTypes.push('plain-text');
    }
    if (this.safeHasDataType(pasteboard.MIMETYPE_TEXT_HTML)) {
      change.contentTypes.push('html');
    }
    if (this.safeHasDataType(pasteboard.MIMETYPE_PIXELMAP)) {
      change.contentTypes.push('image');
    }
    this.sendEvent('onClipboardChanged', change);
  };

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoClipboard');
      Events('onClipboardChanged');
      OnStartObserving('onClipboardChanged', () => {
        if (this.subscribed) {
          return;
        }
        this.board.on('update', this.changed);
        this.subscribed = true;
      });
      OnStopObserving('onClipboardChanged', () => {
        this.stopObserver();
      });
      OnAppEntersBackground(() => {
        this.isForeground = false;
      });
      OnAppEntersForeground(() => {
        this.isForeground = true;
      });
      OnDestroy(() => {
        this.stopObserver();
      });
      AsyncFunction('hasStringAsync', async (): Promise<boolean> => {
        return this.safeHasDataType(pasteboard.MIMETYPE_TEXT_PLAIN) ||
          this.safeHasDataType(pasteboard.MIMETYPE_TEXT_HTML);
      });
      AsyncFunction('getStringAsync', async (args: Object[]): Promise<string> => {
        const hasString = this.safeHasDataType(pasteboard.MIMETYPE_TEXT_PLAIN) ||
          this.safeHasDataType(pasteboard.MIMETYPE_TEXT_HTML);
        if (!hasString) {
          return '';
        }
        const options = args[0] as Record<string, string> | undefined;
        const data = await this.safeGetData();
        if (!data) {
          return '';
        }
        if (options?.['preferredFormat'] === 'html') {
          return data.getPrimaryHtml() ?? data.getPrimaryText() ?? '';
        }
        const primaryText = data.getPrimaryText();
        if (primaryText !== undefined && primaryText !== null && primaryText.length > 0) {
          return primaryText;
        }
        const html = data.getPrimaryHtml();
        if (html !== undefined && html !== null && html.length > 0) {
          return this.stripHtml(html);
        }
        return '';
      });
      AsyncFunction('setStringAsync', async (args: Object[]): Promise<boolean> => {
        const text = args[0] as string;
        const options = args[1] as Record<string, string> | undefined;
        if (options?.['inputFormat'] === 'html') {
          const pasteData = pasteboard.createData(pasteboard.MIMETYPE_TEXT_HTML, text);
          const plainText = this.stripHtml(text);
          if (plainText.length > 0) {
            pasteData.addRecord(pasteboard.MIMETYPE_TEXT_PLAIN, plainText);
          }
          await this.board.setData(pasteData);
          return true;
        }
        await this.board.setData(pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, text));
        return true;
      });
      AsyncFunction('hasImageAsync', async (): Promise<boolean> => {
        return this.safeHasDataType(pasteboard.MIMETYPE_PIXELMAP);
      });
      AsyncFunction('getImageAsync', (args: Object[]) => this.getImage(args[0] as ImageOptions));
      AsyncFunction('setImageAsync', (args: Object[]) => this.setImage(args[0] as string));
    });
  }

  private isPermissionDenied(error: Object): boolean {
    const biz = error as BusinessError;
    return biz?.code === 201;
  }

  private safeHasDataType(mimeType: string): boolean {
    if (!canIUse('SystemCapability.MiscServices.Pasteboard')) {
      return false;
    }
    try {
      return this.board.hasDataType(mimeType);
    } catch {
      return false;
    }
  }

  private stripHtml(html: string): string {
    return html.replace(new RegExp('<[^>]*>', 'g'), '').trim();
  }

  private async safeGetData(): Promise<pasteboard.PasteData | null> {
    await this.ensureReadAccess();
    try {
      return await this.board.getData();
    } catch (error) {
      if (this.isPermissionDenied(error as Object)) {
        return null;
      }
      throw error as Error;
    }
  }

  private async ensureReadAccess(): Promise<void> {
    if (!this.permissions.check('ohos.permission.READ_PASTEBOARD').granted) {
      try {
        await this.permissions.request(['ohos.permission.READ_PASTEBOARD']);
      } catch {
        // Undeclared system_basic ACL permission falls back to empty PasteData per upstream denied contract
      }
    }
  }

  private async getImage(options: ImageOptions): Promise<ClipboardImage | null> {
    if (!this.safeHasDataType(pasteboard.MIMETYPE_PIXELMAP)) {
      return null;
    }
    if (options.format !== 'png' && options.format !== 'jpeg') {
      throw new ExpoError('ERR_CLIPBOARD_IMAGE_FORMAT', 'Expected png or jpeg');
    }
    const dataObj = await this.safeGetData();
    if (!dataObj) {
      return null;
    }
    const pixel = dataObj.getPrimaryPixelMap();
    if (!pixel) {
      return null;
    }
    const packer = image.createImagePacker();
    try {
      const mime = 'image/' + options.format;
      const quality = Math.round(Math.max(0, Math.min(1, options.jpegQuality ?? 1)) * 100);
      const packingOpts: image.PackingOption = { format: mime, quality: quality };
      const data = await packer.packToData(pixel, packingOpts);
      const base64 = await new util.Base64Helper().encodeToString(new Uint8Array(data));
      return new ClipboardImage('data:' + mime + ';base64,' + base64, (await pixel.getImageInfo()).size);
    } finally {
      await packer.release();
      await pixel.release();
    }
  }

  private async setImage(base64: string): Promise<null> {
    const cleaned = base64
      .replace(new RegExp('^data:image/[^;]+;base64,', 'i'), '')
      .replace(new RegExp('\\s+', 'g'), '');
    const bytes = await new util.Base64Helper().decode(cleaned);
    const source = image.createImageSource(bytes.buffer as ArrayBuffer);
    try {
      const pixel = await source.createPixelMap();
      try {
        await this.board.setData(pasteboard.createData(pasteboard.MIMETYPE_PIXELMAP, pixel));
      } finally {
        await pixel.release();
      }
    } finally {
      await source.release();
    }
    return null;
  }

  private stopObserver(): void {
    if (!this.subscribed) {
      return;
    }
    this.board.off('update', this.changed);
    this.subscribed = false;
  }
}
