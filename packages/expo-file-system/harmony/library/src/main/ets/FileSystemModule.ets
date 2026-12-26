import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { BUNDLE_ROOT, BundleAssets, isAsset } from './BundleAssets';
import { CopyOperation } from './CopyOperation';
import { startWatcher } from './FileWatcher';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, picker, statfs } from '@kit.CoreFileKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

function computeDirectorySize(dirPath: string): number {
  let total: number = 0;
  const stack: string[] = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop()!;
    let entries: string[];
    try {
      entries = fs.listFileSync(current);
    } catch (error) {
      continue;
    }
    for (const name of entries) {
      const child = current + '/' + name;
      try {
        const stat = fs.lstatSync(child);
        if (stat.isSymbolicLink()) {
          continue;
        }
        if (stat.isDirectory()) {
          stack.push(child);
        } else if (stat.isFile()) {
          total += stat.size;
        }
      } catch (error) {
        continue;
      }
    }
  }
  return total;
}

class PathInfo {
  public uri: string;
  public exists: boolean;
  public isDirectory: boolean | null = null;
  public size: number | null = null;
  public modificationTime: number | null = null;
  public creationTime: number | null = null;

  constructor(path: string) {
    this.uri = fileUri.getUriFromPath(path);
    this.exists = fs.accessSync(path);
    if (this.exists) {
      const stat = fs.statSync(path);
      this.isDirectory = stat.isDirectory();
      this.size = this.isDirectory ? computeDirectorySize(path) : stat.size;
      this.modificationTime = stat.mtime * 1000;
      this.creationTime = stat.ctime * 1000;
    }
  }
}

class PickedFile {
  public uri: string;
  public name: string;

  constructor(uri: string, name: string) {
    this.uri = uri;
    this.name = name;
  }
}

interface PickFileNativeOptions {
  initialUri?: string;
  mimeTypes?: string[];
  multipleFiles?: boolean;
}

interface CreateOptions {
  intermediates?: boolean;
  overwrite?: boolean;
  idempotent?: boolean;
}

function normalizeSuffix(suffix: string): string {
  const trimmed = suffix.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.startsWith('.') ? trimmed : '.' + trimmed;
}

function extensionsForMime(mimeType: string): string[] {
  const normalized = mimeType.trim().toLowerCase();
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
        const typeId = utd.getUniformDataTypeByMIMEType(normalized);
        if (!typeId) {
          return [];
        }
        return utd.getTypeDescriptor(typeId)?.filenameExtensions ?? [];
      } catch (error) {
        return [];
      }
    }
  }
}

function mimeTypesToSuffixFilters(types: string[]): string[] {
  if (types.length === 0 || types.includes('*/*')) {
    return [];
  }
  const filters: Set<string> = new Set();
  for (const type of types) {
    for (const suffix of extensionsForMime(type)) {
      const clean = normalizeSuffix(suffix);
      if (clean) {
        filters.add(clean);
      }
    }
  }
  if (filters.size === 0) {
    return [];
  }
  return [Array.from(filters).join(',')];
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

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName.split('/').join('_').split('\\').join('_').split('\u0000').join('').trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'picked-file';
  }
  return cleaned;
}

function extractDisplayName(uri: string): string {
  try {
    const parsed = new fileUri.FileUri(uri).name;
    if (parsed) {
      return sanitizeFileName(parsed);
    }
  } catch (error) {
    // Fallback to URI path segment parsing below.
  }
  const slash = uri.lastIndexOf('/');
  const raw = slash >= 0 ? uri.substring(slash + 1) : uri;
  try {
    return sanitizeFileName(decodeURIComponent(raw));
  } catch (error) {
    return sanitizeFileName(raw);
  }
}

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') {
    end -= 1;
  }
  return value.substring(0, end);
}

export class FileSystemModule extends Module {
  private roots: string[] = [];
  private isPicking: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.roots = [trimTrailingSlashes(context.ability.filesDir), trimTrailingSlashes(context.ability.cacheDir)];
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('FileSystem');
      const assets = new BundleAssets(this.appContext);
      Constant('bundleDirectory', (): string => BUNDLE_ROOT);
      Constant('documentDirectory', (): string => fileUri.getUriFromPath(this.appContext.ability.filesDir));
      Constant('cacheDirectory', (): string => fileUri.getUriFromPath(this.appContext.ability.cacheDir));
      AsyncFunction('pickDirectoryAsync', async (args: Object[]) => {
        if (!canIUse('SystemCapability.FileManagement.UserFileService.FolderSelection')) {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'Directory selection is not supported on this HarmonyOS device (missing SystemCapability.FileManagement.UserFileService.FolderSelection).'
          );
        }
        if (this.isPicking) {
          throw new ExpoError('ERR_PICKER_IN_PROGRESS', 'File or directory selection is already in progress');
        }
        this.isPicking = true;
        try {
          const options = new picker.DocumentSelectOptions();
          options.selectMode = picker.DocumentSelectMode.FOLDER;
          options.maxSelectNumber = 1;
          if (typeof args[0] === 'string' && (args[0] as string).length > 0) {
            options.defaultFilePathUri = args[0] as string;
          }
          const selected = await new picker.DocumentViewPicker(this.appContext.ability).select(options);
          if (!selected || selected.length === 0) {
            throw new ExpoError('ERR_DIRECTORY_PICKER_CANCELLED', 'Directory selection cancelled');
          }
          const pickedUri = selected[0];
          try {
            const pickedPath = trimTrailingSlashes(new fileUri.FileUri(pickedUri).path);
            if (pickedPath.length > 0 && !this.roots.includes(pickedPath)) {
              this.roots.push(pickedPath);
            }
          } catch (error) {
            throw new ExpoError('ERR_FILE_URI', 'Invalid picked directory URI: ' + (error as Error).message);
          }
          return pickedUri;
        } finally {
          this.isPicking = false;
        }
      });
      AsyncFunction('pickFileAsync', async (args: Object[]) => {
        const arg0: Object | undefined = args.length > 0 ? args[0] : undefined;
        return this.pickFiles(arg0);
      });
      Function('startWatching', (args: Object[]) => startWatcher(this.appContext, this.resolve(args[0]), args[1] as string));
      Function('stopWatching', (args: Object[]) => {
        this.appContext.resources.release(args[0] as number);
        return null;
      });
      Function('mime', (args: Object[]) => {
        let path: string;
        if (isAsset(args[0])) {
          const uri = args[0] as string;
          if (!assets.info(uri).exists) {
            return '';
          }
          path = uri;
        } else {
          path = this.resolve(args[0]);
          if (!fs.accessSync(path)) {
            return '';
          }
        }
        const dot = path.lastIndexOf('.');
        if (dot <= path.lastIndexOf('/')) {
          return '';
        }
        try {
          const type = utd.getUniformDataTypeByFilenameExtension(path.substring(dot).toLowerCase());
          if (!type) {
            return '';
          }
          const descriptor = utd.getTypeDescriptor(type);
          if (!descriptor || !descriptor.mimeTypes || descriptor.mimeTypes.length === 0) {
            return '';
          }
          return descriptor.mimeTypes[0];
        } catch (error) {
          return '';
        }
      });
      Function('md5', (args: Object[]) => {
        const md = cryptoFramework.createMd('MD5');
        if (isAsset(args[0])) {
          const uri = args[0] as string;
          if (!assets.info(uri).exists) return null;
          md.updateSync({ data: assets.read(uri) });
          return this.hex(md.digestSync().data);
        }
        const path = this.resolve(args[0]);
        if (!fs.accessSync(path)) return null;
        const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
        try {
          const chunk = new ArrayBuffer(65536);
          let n = fs.readSync(file.fd, chunk);
          while (n > 0) {
            md.updateSync({ data: new Uint8Array(chunk, 0, n) });
            n = fs.readSync(file.fd, chunk);
          }
          return this.hex(md.digestSync().data);
        } finally {
          fs.closeSync(file);
        }
      });
      Function('totalSpace', () => statfs.getTotalSizeSync(this.appContext.ability.filesDir));
      Function('freeSpace', () => statfs.getFreeSizeSync(this.appContext.ability.filesDir));
      Function('info', (args: Object[]) => {
        if (isAsset(args[0])) return assets.info(args[0] as string);
        return new PathInfo(this.resolve(args[0]));
      });
      Function('create', (args: Object[]) => this.create(args));
      Function('list', (args: Object[]) => {
        if (isAsset(args[0])) return assets.list(args[0] as string);
        const path = this.resolve(args[0]);
        return fs.listFileSync(path).map((name: string) => new PathInfo(this.resolve(path + '/' + name)));
      });
      Function('delete', (args: Object[]) => {
        const path = this.resolve(args[0], true);
        const directory = fs.statSync(path).isDirectory();
        if (directory !== args[1]) {
          throw new ExpoError('ERR_FILE_TYPE', 'Mismatched file or directory');
        }
        if (directory) {
          fs.rmdirSync(path);
        } else {
          fs.unlinkSync(path);
        }
        return null;
      });
      Function('read', (args: Object[]) => {
        const format = args[1] as string;
        if (!isAsset(args[0])) return this.read(this.resolve(args[0]), format);
        const bytes = assets.read(args[0] as string);
        if (format === 'utf8') return util.TextDecoder.create('utf-8').decodeToString(bytes);
        if (format === 'base64') return new util.Base64Helper().encodeToStringSync(bytes);
        return Array.from(bytes);
      });
      Function('readRange', (args: Object[]) => {
        const offset = args[1] as number;
        const length = args[2] as number;
        if (offset < 0 || length < 0) {
          throw new ExpoError('ERR_FILE_READ', 'Offset and length must be non-negative');
        }
        if (isAsset(args[0])) return Array.from(assets.read(args[0] as string).subarray(offset, offset + length));
        const path = this.resolve(args[0]);
        const size = Math.min(fs.statSync(path).size - offset, length);
        if (size <= 0) {
          return new Array<number>();
        }
        const buffer = new ArrayBuffer(size);
        const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
        try {
          const count = fs.readSync(file.fd, buffer, { offset: offset });
          return Array.from(new Uint8Array(buffer, 0, count));
        } finally {
          fs.closeSync(file);
        }
      });
      Function('writeRange', (args: Object[]) => {
        const path = this.resolve(args[0], true);
        const offset = Math.min(args[1] as number, fs.statSync(path).size);
        const bytes = new Uint8Array(args[2] as number[]);
        const file = fs.openSync(path, fs.OpenMode.WRITE_ONLY);
        try {
          const written = fs.writeSync(file.fd, bytes.buffer as ArrayBuffer, { offset: offset });
          if (written !== bytes.byteLength) {
            throw new ExpoError('ERR_FILE_WRITE', 'Incomplete file write');
          }
          return offset + written;
        } finally {
          fs.closeSync(file);
        }
      });
      Function('write', (args: Object[]) => this.write(args));
      AsyncFunction('copyAsync', async (args: Object[]): Promise<null> => {
        await this.prepareCopy(assets, args).copy();
        return null;
      });
      Function('relocate', (args: Object[]) => {
        if (args[2] !== true) {
          this.prepareCopy(assets, args).copySync();
          return args[1];
        }
        const origin = this.resolve(args[0], true);
        const destination = this.resolve(args[1], true);
        if (!fs.accessSync(origin)) {
          throw new ExpoError('ERR_FILE_NOT_FOUND', 'Source path does not exist');
        }
        if (origin === destination || destination.startsWith(origin + '/') || origin.startsWith(destination + '/')) {
          throw new ExpoError('ERR_FILE_URI', 'Move paths overlap');
        }
        if (fs.accessSync(destination)) {
          if (args[3] !== true) {
            throw new ExpoError('ERR_FILE_EXISTS', 'Destination exists');
          }
          const originIsDir = fs.lstatSync(origin).isDirectory();
          const destIsDir = fs.lstatSync(destination).isDirectory();
          if (originIsDir !== destIsDir) {
            throw new ExpoError('ERR_FILE_TYPE', 'Cannot overwrite mismatched file or directory');
          }
          if (destIsDir) {
            fs.rmdirSync(destination);
          } else {
            fs.unlinkSync(destination);
          }
        }
        fs.renameSync(origin, destination);
        return fileUri.getUriFromPath(destination);
      });
    });
  }

  private async pickFiles(rawInput: Object | undefined): Promise<Object> {
    if (this.isPicking) {
      throw new ExpoError('ERR_PICKER_IN_PROGRESS', 'File or directory selection is already in progress');
    }
    this.isPicking = true;
    try {
      const input: PickFileNativeOptions = rawInput !== undefined && rawInput !== null
        ? (rawInput as PickFileNativeOptions)
        : {};
      const options = new picker.DocumentSelectOptions();
      if (input.initialUri && input.initialUri.length > 0) {
        options.defaultFilePathUri = input.initialUri;
      }
      const isMultiple = input.multipleFiles === true;
      if (!isMultiple) {
        options.maxSelectNumber = 1;
      }
      if (input.mimeTypes && input.mimeTypes.length > 0) {
        const filters = mimeTypesToSuffixFilters(input.mimeTypes);
        if (filters.length > 0) {
          options.fileSuffixFilters = filters;
        }
      }
      const selected = await new picker.DocumentViewPicker(this.context.ability).select(options);
      if (!selected || selected.length === 0) {
        throw new ExpoError('ERR_FILE_PICKER_CANCELLED', 'File selection cancelled');
      }
      const pickerRoot = trimTrailingSlashes(this.context.ability.cacheDir) + '/ExpoFileSystemPicker';
      ensureDirectory(pickerRoot);
      const results: PickedFile[] = [];
      for (const srcUri of selected) {
        const itemDir = pickerRoot + '/' + util.generateRandomUUID(true);
        ensureDirectory(itemDir);
        const name = extractDisplayName(srcUri);
        const destPath = itemDir + '/' + name;
        const file = await fs.open(srcUri, fs.OpenMode.READ_ONLY);
        try {
          await fs.copyFile(file.fd, destPath);
        } catch (copyError) {
          try {
            if (fs.accessSync(destPath)) {
              await fs.unlink(destPath);
            }
          } catch (unlinkError) {
            // Ignore cleanup failure for non-existent destination.
          }
          try {
            if (fs.accessSync(itemDir)) {
              fs.rmdirSync(itemDir);
            }
          } catch (rmdirError) {
            // Ignore cleanup failure for staging directory.
          }
          throw copyError as Error;
        } finally {
          try {
            await fs.close(file);
          } catch (closeError) {
            console.warn((closeError as Error).message);
          }
        }
        results.push(new PickedFile(fileUri.getUriFromPath(destPath), name));
      }
      if (isMultiple) {
        return results;
      }
      return results[0];
    } finally {
      this.isPicking = false;
    }
  }

  private hex(bytes: Uint8Array): string {
    let digest = '';
    bytes.forEach((byte: number) => {
      digest += byte.toString(16).padStart(2, '0');
    });
    return digest;
  }

  private prepareCopy(assets: BundleAssets, args: Object[]): CopyOperation {
    const source = isAsset(args[0]) ? args[0] as string : this.resolve(args[0], true);
    return new CopyOperation(assets, source, this.resolve(args[1], true), args[3] === true);
  }

  // Accept only app-owned files (or user-selected allowed roots). Do not follow symlinks or mutate a root directory.
  private resolve(input: Object, child: boolean = false): string {
    if (typeof input !== 'string') {
      throw new ExpoError('ERR_FILE_URI', 'A file URI is required');
    }
    let rawPath: string;
    if (input.startsWith('file://')) {
      try {
        rawPath = new fileUri.FileUri(input).path;
      } catch (error) {
        throw new ExpoError('ERR_FILE_URI', 'Invalid file URI: ' + (error as Error).message);
      }
    } else {
      rawPath = input;
    }
    const path = trimTrailingSlashes(rawPath);
    const root = this.roots.find((base: string) => path === base || path.startsWith(base + '/'));
    if (!root || (child && root === path)) {
      throw new ExpoError('ERR_FILE_URI', 'Expected a cache or documents path');
    }
    if (path === root) {
      return path;
    }
    let current = root;
    for (const segment of path.substring(root.length + 1).split('/')) {
      if (!segment || segment === '..' || segment === '.' || segment.includes('\u0000')) {
        throw new ExpoError('ERR_FILE_URI', 'Invalid path segment');
      }
      current += '/' + segment;
      if (fs.accessSync(current) && fs.lstatSync(current).isSymbolicLink()) {
        throw new ExpoError('ERR_FILE_URI', 'Symbolic links are not supported');
      }
    }
    return path;
  }

  private create(args: Object[]): null {
    const path = this.resolve(args[0], true);
    const directory = args[1] === true;
    const rawOptions = args[2];
    const options: CreateOptions = rawOptions !== undefined && rawOptions !== null
      ? (rawOptions as CreateOptions)
      : {};
    if (fs.accessSync(path)) {
      if (fs.statSync(path).isDirectory() !== directory) {
        throw new ExpoError('ERR_FILE_TYPE', 'Mismatched file or directory');
      }
      if (directory && options.idempotent) {
        return null;
      }
      if (!options.overwrite) {
        throw new ExpoError('ERR_FILE_EXISTS', 'Path exists');
      }
      if (directory) {
        fs.rmdirSync(path);
      }
    }
    if (directory) {
      fs.mkdirSync(path, options.intermediates === true);
    } else {
      const parent = path.substring(0, path.lastIndexOf('/'));
      if (options.intermediates && !fs.accessSync(parent)) {
        fs.mkdirSync(parent, true);
      }
      const file = fs.openSync(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC);
      fs.closeSync(file);
    }
    return null;
  }

  private read(path: string, encoding: string): Object {
    if (encoding === 'utf8') {
      return fs.readTextSync(path);
    }
    const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
    try {
      const size = fs.statSync(file.fd).size;
      const buffer = new ArrayBuffer(size);
      const count = size > 0 ? fs.readSync(file.fd, buffer) : 0;
      if (count !== size) {
        throw new ExpoError('ERR_FILE_READ', 'Incomplete file read');
      }
      const bytes = new Uint8Array(buffer);
      if (encoding === 'base64') {
        return new util.Base64Helper().encodeToStringSync(bytes);
      }
      return Array.from(bytes);
    } finally {
      fs.closeSync(file);
    }
  }

  private write(args: Object[]): null {
    const path = this.resolve(args[0], true);
    let data: Uint8Array;
    if (args[2] === 'bytes') {
      data = new Uint8Array(args[1] as number[]);
    } else if (args[2] === 'base64') {
      const text = args[1] as string;
      data = text.length === 0 ? new Uint8Array(0) : new util.Base64Helper().decodeSync(text);
    } else {
      const text = args[1] as string;
      data = text.length === 0 ? new Uint8Array(0) : new util.TextEncoder().encodeInto(text);
    }
    const mode = args[3] === true ? fs.OpenMode.APPEND : fs.OpenMode.TRUNC;
    const file = fs.openSync(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | mode);
    try {
      if (data.length > 0 && fs.writeSync(file.fd, data.slice().buffer as ArrayBuffer) !== data.length) {
        throw new ExpoError('ERR_FILE_WRITE', 'Incomplete file write');
      }
    } finally {
      fs.closeSync(file);
    }
    return null;
  }
}
