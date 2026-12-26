import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, picker } from '@kit.CoreFileKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface Options {
  type?: string[];
  multiple?: boolean;
  initialUri?: string;
  copyToCacheDirectory?: boolean;
}

function extractName(uri: string): string {
  try {
    const parsed = new fileUri.FileUri(uri).name;
    if (parsed) {
      return parsed;
    }
  } catch (error) {
    // Fallback to URI path segment parsing below.
  }
  const slash = uri.lastIndexOf('/');
  const raw = slash >= 0 ? uri.substring(slash + 1) : uri;
  try {
    return decodeURIComponent(raw);
  } catch (error) {
    return raw;
  }
}

function extractExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot >= name.length - 1) {
    return '';
  }
  const suffix = name.substring(dot);
  const pattern = new RegExp('^\\.[a-zA-Z0-9]+$');
  return pattern.test(suffix) ? suffix : '';
}

class DocumentAsset {
  public name: string;
  public uri: string;
  public size: number;
  public lastModified: number;
  public mimeType: string | undefined = undefined;

  constructor(uri: string, stat: fs.Stat) {
    this.name = extractName(uri);
    this.uri = uri;
    this.size = stat.size;
    this.lastModified = stat.mtime > 0 ? Math.round(stat.mtime * 1000) : Date.now();
    const dot = this.name.lastIndexOf('.');
    if (dot >= 0 && dot < this.name.length - 1) {
      try {
        const id = utd.getUniformDataTypeByFilenameExtension(this.name.substring(dot).toLowerCase());
        const mimeTypes = utd.getTypeDescriptor(id)?.mimeTypes;
        this.mimeType = mimeTypes && mimeTypes.length > 0 ? mimeTypes[0] : undefined;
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

function normalizeSuffix(suffix: string): string {
  const trimmed = suffix.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.startsWith('.') ? trimmed : '.' + trimmed;
}

function extensions(type: string): string[] {
  const normalized = type.trim().toLowerCase();
  switch (normalized) {
    case 'image/*':
      return ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.gif', '.bmp', '.svg'];
    case 'audio/*':
      return ['.mp3', '.wav', '.flac', '.aac', '.m4a', '.ogg'];
    case 'video/*':
      return ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.3gp'];
    case 'text/*':
      return ['.txt', '.csv', '.md', '.html', '.xml'];
    case 'application/*':
      return ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip', '.json'];
    default: {
      try {
        const id = utd.getUniformDataTypeByMIMEType(normalized);
        if (!id) {
          return [];
        }
        return utd.getTypeDescriptor(id)?.filenameExtensions ?? [];
      } catch (error) {
        return [];
      }
    }
  }
}

function ensureDirectory(dirPath: string): void {
  try {
    if (!fs.accessSync(dirPath)) {
      fs.mkdirSync(dirPath, true);
    }
  } catch (error) {
    try {
      fs.mkdirSync(dirPath, true);
    } catch (mkdirError) {
      // Directory may already exist from a concurrent call.
    }
  }
}

export class DocumentPickerModule extends Module {
  private busy: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDocumentPicker');
      AsyncFunction('getDocumentAsync', (args: Object[]) => this.select(args[0] as Options));
    });
  }

  private async select(input: Options): Promise<Documents> {
    if (this.busy) {
      throw new ExpoError('ERR_DOCUMENT_PICKER_IN_PROGRESS', 'Document selection is already in progress');
    }
    const types = input?.type;
    if (!types || types.length === 0) {
      throw new ExpoError('ERR_DOCUMENT_PICKER_TYPE', "The 'type' argument must be a non-empty array.");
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
      if (!types.includes('*/*')) {
        const filters: Set<string> = new Set();
        types.forEach((type: string) => {
          extensions(type).forEach((suffix: string) => {
            const clean = normalizeSuffix(suffix);
            if (clean) {
              filters.add(clean);
            }
          });
        });
        if (filters.size === 0) {
          throw new ExpoError('ERR_DOCUMENT_PICKER_TYPE', 'No file extensions match the requested types');
        }
        options.fileSuffixFilters = [Array.from(filters).join(',')];
      }
      const selected = await new picker.DocumentViewPicker(this.context.ability).select(options);
      const result = new Documents();
      if (!selected || selected.length === 0) {
        return result;
      }
      const copyToCache = input.copyToCacheDirectory !== false;
      const cacheSubDir = this.context.ability.cacheDir + '/DocumentPicker';
      if (copyToCache) {
        ensureDirectory(cacheSubDir);
      }
      const assets: DocumentAsset[] = [];
      for (const uri of selected) {
        const file = await fs.open(uri, fs.OpenMode.READ_ONLY);
        try {
          const asset = new DocumentAsset(uri, await fs.stat(file.fd));
          if (copyToCache) {
            const suffix = extractExtension(asset.name);
            const path = cacheSubDir + '/' + util.generateRandomUUID(true) + suffix;
            try {
              await fs.copyFile(file.fd, path);
            } catch (copyError) {
              try {
                await fs.unlink(path);
              } catch (unlinkError) {
                // Ignore cleanup failure for non-existent destination.
              }
              throw copyError as Error;
            }
            asset.uri = fileUri.getUriFromPath(path);
          }
          assets.push(asset);
        } finally {
          try {
            await fs.close(file);
          } catch (closeError) {
            console.warn((closeError as Error).message);
          }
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
