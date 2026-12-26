import { util } from '@kit.ArkTS';
import { pasteboard } from '@kit.BasicServicesKit';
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

  constructor(context: ExpoModuleContext) {
    super(context);
    this.permissions = new ExpoPermissions(context);
  }
  private changed = (): void => {
    const change = new Change();
    if (this.board.hasDataType(pasteboard.MIMETYPE_TEXT_PLAIN)) {
      change.contentTypes.push('plain-text');
    }
    if (this.board.hasDataType(pasteboard.MIMETYPE_TEXT_HTML)) {
      change.contentTypes.push('html');
    }
    if (this.board.hasDataType(pasteboard.MIMETYPE_PIXELMAP)) {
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
      OnDestroy(() => {
        this.stopObserver();
      });
      AsyncFunction('hasStringAsync', async (): Promise<boolean> => {
        return this.board.hasDataType(pasteboard.MIMETYPE_TEXT_PLAIN) ||
          this.board.hasDataType(pasteboard.MIMETYPE_TEXT_HTML);
      });
      AsyncFunction('getStringAsync', async (args: Object[]): Promise<string> => {
        const hasString = this.board.hasDataType(pasteboard.MIMETYPE_TEXT_PLAIN) ||
          this.board.hasDataType(pasteboard.MIMETYPE_TEXT_HTML);
        if (!hasString) {
          return '';
        }
        await this.ensureReadAccess();
        const options = args[0] as Record<string, string>;
        const data = await this.board.getData();
        if (options?.['preferredFormat'] === 'html') {
          return data.getPrimaryHtml() ?? '';
        }
        return data.getPrimaryText() ?? '';
      });
      AsyncFunction('setStringAsync', async (args: Object[]): Promise<boolean> => {
        const options = args[1] as Record<string, string>;
        const type = options?.['inputFormat'] === 'html' ? pasteboard.MIMETYPE_TEXT_HTML : pasteboard.MIMETYPE_TEXT_PLAIN;
        await this.board.setData(pasteboard.createData(type, args[0] as string));
        return true;
      });
      AsyncFunction('hasImageAsync', async (): Promise<boolean> => {
        return this.board.hasDataType(pasteboard.MIMETYPE_PIXELMAP);
      });
      AsyncFunction('getImageAsync', (args: Object[]) => this.getImage(args[0] as ImageOptions));
      AsyncFunction('setImageAsync', (args: Object[]) => this.setImage(args[0] as string));
    });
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
    if (!this.board.hasDataType(pasteboard.MIMETYPE_PIXELMAP)) {
      return null;
    }
    if (options.format !== 'png' && options.format !== 'jpeg') {
      throw new ExpoError('ERR_CLIPBOARD_IMAGE_FORMAT', 'Expected png or jpeg');
    }
    await this.ensureReadAccess();
    const pixel = (await this.board.getData()).getPrimaryPixelMap();
    if (!pixel) {
      return null;
    }
    const packer = image.createImagePacker();
    try {
      const mime = 'image/' + options.format;
      const quality = Math.round(Math.max(0, Math.min(1, options.jpegQuality ?? 1)) * 100);
      const data = await packer.packToData(pixel, { format: mime, quality: quality });
      const base64 = await new util.Base64Helper().encodeToString(new Uint8Array(data));
      return new ClipboardImage('data:' + mime + ';base64,' + base64, (await pixel.getImageInfo()).size);
    } finally {
      await packer.release();
      await pixel.release();
    }
  }

  private async setImage(base64: string): Promise<null> {
    const bytes = await new util.Base64Helper().decode(base64);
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
