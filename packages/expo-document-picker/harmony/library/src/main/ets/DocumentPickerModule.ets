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
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

interface Options {
  type?: string[];
  multiple?: boolean;
  initialUri?: string;
  copyToCacheDirectory?: boolean;
}

function stripUriSuffix(uri: string): string {
  const hashIdx = uri.indexOf('#');
  const noHash = hashIdx >= 0 ? uri.substring(0, hashIdx) : uri;
  const queryIdx = noHash.indexOf('?');
  return queryIdx >= 0 ? noHash.substring(0, queryIdx) : noHash;
}

function normalizeLocalPath(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.startsWith('file:///')) {
    const stripped = stripUriSuffix(uri.substring(7));
    try {
      return decodeURIComponent(stripped);
    } catch (_error) {
      return stripped;
    }
  }
  return uri;
}

function extractName(uri: string): string {
  const clean = stripUriSuffix(uri);
  try {
    const parsed = new fileUri.FileUri(clean).name;
    if (parsed) {
      return parsed;
    }
  } catch (_error) {
    // Fallback to URI path segment parsing below.
  }
  const slash = clean.lastIndexOf('/');
  const raw = slash >= 0 ? clean.substring(slash + 1) : clean;
  try {
    return decodeURIComponent(raw);
  } catch (_error) {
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

function fallbackMimeType(ext: string): string | undefined {
  switch (ext) {
    case '.txt':
    case '.log':
      return 'text/plain';
    case '.csv':
      return 'text/csv';
    case '.md':
      return 'text/markdown';
    case '.html':
    case '.htm':
      return 'text/html';
    case '.json':
      return 'application/json';
    case '.xml':
      return 'application/xml';
    case '.pdf':
      return 'application/pdf';
    case '.zip':
      return 'application/zip';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.mp4':
      return 'video/mp4';
    case '.mp3':
      return 'audio/mpeg';
    default:
      return undefined;
  }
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
    if (dot > 0 && dot < this.name.length - 1) {
      const ext = this.name.substring(dot).toLowerCase();
      try {
        const id = utd.getUniformDataTypeByFilenameExtension(ext);
        if (id) {
          const mimeTypes = utd.getTypeDescriptor(id)?.mimeTypes;
          this.mimeType = mimeTypes && mimeTypes.length > 0 ? mimeTypes[0] : undefined;
        }
      } catch (_error) {
        this.mimeType = undefined;
      }
      if (!this.mimeType) {
        this.mimeType = fallbackMimeType(ext);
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

function normalizeMime(type: string): string {
  return type.split(';')[0].trim().toLowerCase();
}

function isWildcardType(normalized: string): boolean {
  return normalized === '*/*' || normalized === '*' || normalized === 'application/octet-stream';
}

function extensions(normalized: string): string[] {
  switch (normalized) {
    case 'image/*':
      return ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.heif', '.gif', '.bmp', '.svg', '.tif', '.tiff', '.ico'];
    case 'audio/*':
      return ['.mp3', '.wav', '.flac', '.aac', '.m4a', '.ogg', '.opus', '.amr'];
    case 'video/*':
      return ['.mp4', '.m4v', '.mov', '.mkv', '.webm', '.avi', '.3gp'];
    case 'text/*':
      return ['.txt', '.csv', '.md', '.html', '.xml', '.rtf', '.log', '.yaml', '.yml', '.json'];
    case 'application/*':
      return ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip', '.json', '.gz', '.7z', '.tar', '.rar', '.epub'];
    default: {
      try {
        const ids = utd.getUniformDataTypesByMIMEType(normalized);
        const out: string[] = [];
        for (let i = 0; i < ids.length; i++) {
          const exts = utd.getTypeDescriptor(ids[i])?.filenameExtensions;
          if (exts) {
            for (let j = 0; j < exts.length; j++) {
              out.push(exts[j]);
            }
          }
        }
        return out;
      } catch (_error) {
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
  } catch (_error) {
    try {
      fs.mkdirSync(dirPath, true);
    } catch (_mkdirError) {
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
      OnDestroy(() => {
        this.busy = false;
      });
    });
  }

  private async select(input: Options): Promise<Documents> {
    if (!canIUse('SystemCapability.FileManagement.UserFileService')) {
      throw new ExpoError('ERR_DOCUMENT_PICKER_UNAVAILABLE', 'Document picker is not available on this device');
    }
    if (this.busy) {
      throw new ExpoError('ERR_DOCUMENT_PICKER_IN_PROGRESS', 'Document selection is already in progress');
    }
    const rawTypes = input?.type;
    if (!Array.isArray(rawTypes) || rawTypes.length === 0) {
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
      const normalizedTypes: string[] = [];
      for (let i = 0; i < rawTypes.length; i++) {
        if (typeof rawTypes[i] === 'string') {
          const mime = normalizeMime(rawTypes[i]);
          if (mime) {
            normalizedTypes.push(mime);
          }
        }
      }
      if (normalizedTypes.length === 0) {
        throw new ExpoError('ERR_DOCUMENT_PICKER_TYPE', "The 'type' argument must be a non-empty array.");
      }
      if (!normalizedTypes.some((mime: string) => isWildcardType(mime))) {
        const filters: Set<string> = new Set();
        normalizedTypes.forEach((mime: string) => {
          extensions(mime).forEach((suffix: string) => {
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
      let rawSelected: string[];
      try {
        rawSelected = await new picker.DocumentViewPicker(this.context.ability).select(options);
      } catch (selectErr) {
        if (selectErr instanceof ExpoError) {
          throw selectErr;
        }
        throw new ExpoError('ERR_DOCUMENT_PICKER', (selectErr as Error).message || 'Document picker failed');
      }
      const result = new Documents();
      if (!rawSelected || rawSelected.length === 0) {
        return result;
      }
      const selected = input.multiple ? rawSelected : [rawSelected[0]];
      const copyToCache = input.copyToCacheDirectory !== false;
      const cacheSubDir = this.context.ability.cacheDir + '/DocumentPicker';
      if (copyToCache) {
        ensureDirectory(cacheSubDir);
      }
      const assets: DocumentAsset[] = [];
      const copiedPaths: string[] = [];
      try {
        for (const uri of selected) {
          const targetUri = normalizeLocalPath(uri);
          const file = await fs.open(targetUri, fs.OpenMode.READ_ONLY);
          try {
            const stat = await fs.stat(file.fd);
            if (!stat.isFile()) {
              throw new ExpoError('ERR_DOCUMENT_PICKER', 'Selected URI is not a regular file');
            }
            const asset = new DocumentAsset(uri, stat);
            if (copyToCache) {
              const suffix = extractExtension(asset.name);
              const path = cacheSubDir + '/' + util.generateRandomUUID(true) + suffix;
              try {
                await fs.copyFile(file.fd, path);
              } catch (copyError) {
                try {
                  await fs.unlink(path);
                } catch (_unlinkError) {
                  // Ignore cleanup failure for non-existent destination.
                }
                throw copyError as Error;
              }
              copiedPaths.push(path);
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
      } catch (loopError) {
        for (let i = 0; i < copiedPaths.length; i++) {
          try {
            await fs.unlink(copiedPaths[i]);
          } catch (_unlinkErr) {
            // Best-effort rollback cleanup.
          }
        }
        throw loopError as Error;
      }
      result.assets = assets;
      result.canceled = false;
      return result;
    } finally {
      this.busy = false;
    }
  }
}
