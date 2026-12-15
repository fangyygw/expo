import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, picker } from '@kit.CoreFileKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface Options {
  type: string[];
  multiple: boolean;
  initialUri?: string;
  copyToCacheDirectory: boolean;
}

class DocumentAsset {
  public name: string;
  public uri: string;
  public size: number;
  public lastModified: number;
  public mimeType: string | undefined = undefined;

  constructor(uri: string, stat: fs.Stat) {
    this.name = new fileUri.FileUri(uri).name;
    this.uri = uri;
    this.size = stat.size;
    this.lastModified = stat.mtime * 1000;
    const dot = this.name.lastIndexOf('.');
    if (dot >= 0) {
      try {
        const id = utd.getUniformDataTypeByFilenameExtension(this.name.substring(dot).toLowerCase());
        this.mimeType = utd.getTypeDescriptor(id)?.mimeTypes[0];
      } catch (error) {
        this.mimeType = undefined;
      }
    }
  }
}

class Documents {
  public canceled: boolean = true;
  public assets: DocumentAsset[] | null = null;
}

function extensions(type: string): string[] {
  switch (type) {
    case 'image/*':
      return ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.gif', '.bmp', '.svg'];
    case 'audio/*':
      return ['.mp3', '.wav', '.flac', '.aac', '.m4a', '.ogg'];
    case 'video/*':
      return ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.3gp'];
    case 'text/*':
      return ['.txt', '.csv', '.md', '.html', '.xml'];
    default:
      const id = utd.getUniformDataTypeByMIMEType(type);
      return utd.getTypeDescriptor(id)?.filenameExtensions ?? [];
  }
}

export class DocumentPickerModule extends ExpoModule {
  public name: string = 'ExpoDocumentPicker';
  private busy: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getDocumentAsync', (args: Object[]) => this.select(args[0] as Options));
  }

  private async select(input: Options): Promise<Documents> {
    if (this.busy) {
      throw new ExpoError('ERR_DOCUMENT_PICKER_IN_PROGRESS', 'Document selection is already in progress');
    }
    this.busy = true;
    try {
      const options = new picker.DocumentSelectOptions();
      if (input.initialUri) {
        options.defaultFilePathUri = input.initialUri;
      }
      if (!input.multiple) {
        options.maxSelectNumber = 1;
      }
      if (input.type.length > 0 && !input.type.includes('*/*')) {
        const filters: Set<string> = new Set();
        input.type.forEach((type: string) => {
          extensions(type).forEach((suffix: string) => filters.add(suffix));
        });
        if (filters.size === 0) {
          throw new ExpoError('ERR_DOCUMENT_PICKER_TYPE', 'No file extensions match the requested types');
        }
        options.fileSuffixFilters = [Array.from(filters).join(',')];
      }
      const selected = await new picker.DocumentViewPicker(this.context.ability).select(options);
      const result = new Documents();
      if (selected.length === 0) {
        return result;
      }
      const assets: DocumentAsset[] = [];
      for (const uri of selected) {
        const file = await fs.open(uri, fs.OpenMode.READ_ONLY);
        try {
          const asset = new DocumentAsset(uri, await fs.stat(file.fd));
          if (input.copyToCacheDirectory) {
            const suffix = asset.name.match(/\.[a-zA-Z0-9]+$/)?.[0] ?? '';
            const path = this.context.ability.cacheDir + '/' + util.generateRandomUUID(true) + suffix;
            await fs.copyFile(file.fd, path);
            asset.uri = fileUri.getUriFromPath(path);
          }
          assets.push(asset);
        } finally {
          await fs.close(file);
        }
      }
      result.assets = assets;
      result.canceled = false;
      return result;
    } finally {
      this.busy = false;
    }
  }
}
