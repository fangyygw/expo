import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { BUNDLE_ROOT, BundleAssets, FileRecordLike, isAsset } from './BundleAssets';
import { CopyOperation } from './CopyOperation';
import { ExpoFileSystemWatcher } from './FileWatcher';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri, picker, statfs } from '@kit.CoreFileKit';
import {
  AsyncFunction,
  Class,
  Constant,
  Constructor,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  requireBytes,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

const SLASH_REGEX: RegExp = new RegExp('[\\\\/]');

function computeDirectorySize(dirPath: string): number {
  let total: number = 0;
  const stack: string[] = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop()!;
    let entries: string[];
    try {
      entries = fs.listFileSync(current);
    } catch {
      continue;
    }
    for (let i = 0; i < entries.length; i++) {
      const child = current + '/' + entries[i];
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
      } catch {
        continue;
      }
    }
  }
  return total;
}

class PathInfoRecord implements FileRecordLike {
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

class SimplePathInfo {
  public exists: boolean;
  public isDirectory: boolean | null;

  constructor(exists: boolean, isDirectory: boolean | null) {
    this.exists = exists;
    this.isDirectory = isDirectory;
  }
}

class MissingPathInfo {
  public exists: boolean = false;
  public uri: string;

  constructor(uri: string) {
    this.uri = uri;
  }
}

class FileInfoResult {
  public exists: boolean = true;
  public uri: string;
  public isDirectory: boolean | null;
  public size: number | null;
  public modificationTime: number | null;
  public creationTime: number | null;
  public md5?: string | null;

  constructor(uri: string, isDir: boolean | null, size: number | null, mtime: number | null, ctime: number | null) {
    this.uri = uri;
    this.isDirectory = isDir;
    this.size = size;
    this.modificationTime = mtime;
    this.creationTime = ctime;
  }
}

class DirectoryInfoResult {
  public exists: boolean = true;
  public uri: string;
  public isDirectory: boolean | null;
  public size: number | null;
  public modificationTime: number | null;
  public creationTime: number | null;
  public files: string[];

  constructor(
    uri: string,
    isDir: boolean | null,
    size: number | null,
    mtime: number | null,
    ctime: number | null,
    files: string[]
  ) {
    this.uri = uri;
    this.isDirectory = isDir;
    this.size = size;
    this.modificationTime = mtime;
    this.creationTime = ctime;
    this.files = files;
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
      } catch {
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
  for (let i = 0; i < types.length; i++) {
    const exts = extensionsForMime(types[i]);
    for (let j = 0; j < exts.length; j++) {
      const clean = normalizeSuffix(exts[j]);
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
  } catch {
    try {
      fs.mkdirSync(dirPath, true);
    } catch {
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
  } catch {
    // Fallback to URI path segment parsing below.
  }
  const slash = uri.lastIndexOf('/');
  const raw = slash >= 0 ? uri.substring(slash + 1) : uri;
  try {
    return sanitizeFileName(decodeURIComponent(raw));
  } catch {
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

function uriDirname(uri: string): string {
  const trimmed = trimTrailingSlashes(uri);
  const idx = trimmed.lastIndexOf('/');
  if (idx <= 0) {
    return trimmed;
  }
  return trimmed.substring(0, idx);
}

function uriBasename(uri: string): string {
  const trimmed = trimTrailingSlashes(uri);
  const idx = trimmed.lastIndexOf('/');
  return idx >= 0 ? trimmed.substring(idx + 1) : trimmed;
}

function joinChildUri(parent: string, name: string): string {
  if (name.length === 0 || name === '.' || name === '..' || SLASH_REGEX.test(name)) {
    throw new ExpoError('ERR_FILE_NAME', 'Expected a single file name');
  }
  const base = trimTrailingSlashes(parent);
  return base + '/' + name;
}

function hexDigest(bytes: Uint8Array): string {
  let digest = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    digest += bytes[i].toString(16).padStart(2, '0');
  }
  return digest;
}

function readOverwriteOption(raw: Object | null | undefined): boolean {
  if (raw !== null && raw !== undefined && typeof raw === 'object') {
    const rec = raw as Record<string, Object>;
    return rec['overwrite'] === true;
  }
  return false;
}

class FileSystemRuntime {
  public readonly context: ExpoModuleContext;
  public readonly roots: string[];
  public readonly assets: BundleAssets;
  public readonly explicitMimeTypes: Map<string, string> = new Map();

  constructor(context: ExpoModuleContext) {
    this.context = context;
    this.roots = [
      trimTrailingSlashes(context.ability.filesDir),
      trimTrailingSlashes(context.ability.cacheDir),
    ];
    this.assets = new BundleAssets(context);
  }

  public addAllowedRoot(path: string): void {
    if (path.length > 0 && !this.roots.includes(path)) {
      this.roots.push(path);
    }
  }

  public resolve(input: Object, child: boolean = false): string {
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
    const segments = path.substring(root.length + 1).split('/');
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      if (!segment || segment === '..' || segment === '.' || segment.includes('\u0000')) {
        throw new ExpoError('ERR_FILE_URI', 'Invalid path segment');
      }
      current += '/' + segment;
      if (fs.accessSync(current) && fs.lstatSync(current).isSymbolicLink()) {
        throw new ExpoError('ERR_FILE_URI', 'Symbolic links are rejected');
      }
    }
    return path;
  }

  public getInfo(uri: string): FileRecordLike {
    if (isAsset(uri)) {
      return this.assets.info(uri);
    }
    return new PathInfoRecord(this.resolve(uri));
  }

  public list(uri: string): FileRecordLike[] {
    if (isAsset(uri)) {
      return this.assets.list(uri);
    }
    const path = this.resolve(uri);
    const names = fs.listFileSync(path);
    const out: FileRecordLike[] = [];
    for (let i = 0; i < names.length; i++) {
      out.push(new PathInfoRecord(this.resolve(path + '/' + names[i])));
    }
    return out;
  }

  public create(uri: string, directory: boolean, rawOptions: Object | null | undefined): void {
    const path = this.resolve(uri, true);
    const options: CreateOptions = rawOptions !== undefined && rawOptions !== null
      ? (rawOptions as CreateOptions)
      : {};
    if (fs.accessSync(path)) {
      if (fs.statSync(path).isDirectory() !== directory) {
        throw new ExpoError('ERR_FILE_TYPE', 'Mismatched file or directory');
      }
      if (directory && options.idempotent) {
        return;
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
      this.explicitMimeTypes.delete(uri);
    }
  }

  public deletePath(uri: string, directory: boolean): void {
    const path = this.resolve(uri, true);
    const isDir = fs.statSync(path).isDirectory();
    if (isDir !== directory) {
      throw new ExpoError('ERR_FILE_TYPE', 'Mismatched file or directory');
    }
    if (isDir) {
      fs.rmdirSync(path);
    } else {
      fs.unlinkSync(path);
    }
    this.clearExplicitMime(uri, directory);
  }

  public mime(uri: string): string {
    const info = this.getInfo(uri);
    if (!info.exists || info.isDirectory === true) {
      return '';
    }
    const explicit = this.explicitMimeTypes.get(uri);
    if (explicit !== undefined) {
      return explicit;
    }
    const path = isAsset(uri) ? uri : this.resolve(uri);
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
    } catch {
      return '';
    }
  }

  public md5(uri: string): string | null {
    const md = cryptoFramework.createMd('MD5');
    if (isAsset(uri)) {
      if (!this.assets.info(uri).exists) {
        return null;
      }
      const assetData = this.assets.read(uri);
      if (assetData.byteLength > 0) {
        md.updateSync({ data: assetData });
      }
      return hexDigest(md.digestSync().data);
    }
    const path = this.resolve(uri);
    if (!fs.accessSync(path)) {
      return null;
    }
    const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
    try {
      const chunk = new ArrayBuffer(65536);
      let n = fs.readSync(file.fd, chunk);
      while (n > 0) {
        md.updateSync({ data: new Uint8Array(chunk, 0, n) });
        n = fs.readSync(file.fd, chunk);
      }
      return hexDigest(md.digestSync().data);
    } finally {
      fs.closeSync(file);
    }
  }

  public readText(uri: string): string {
    if (isAsset(uri)) {
      return util.TextDecoder.create('utf-8').decodeToString(this.assets.read(uri));
    }
    return fs.readTextSync(this.resolve(uri));
  }

  public readBytes(uri: string): Uint8Array {
    if (isAsset(uri)) {
      const raw = this.assets.read(uri);
      const copy = new Uint8Array(raw.byteLength);
      copy.set(raw);
      return copy;
    }
    const path = this.resolve(uri);
    const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
    try {
      const size = fs.statSync(file.fd).size;
      if (size <= 0) {
        return new Uint8Array(0);
      }
      const buffer = new ArrayBuffer(size);
      const count = fs.readSync(file.fd, buffer);
      if (count !== size) {
        throw new ExpoError('ERR_FILE_READ', 'Incomplete file read');
      }
      return new Uint8Array(buffer);
    } finally {
      fs.closeSync(file);
    }
  }

  public readBase64(uri: string): string {
    return new util.Base64Helper().encodeToStringSync(this.readBytes(uri));
  }

  public readRange(uri: string, offset: number, length: number): Uint8Array {
    if (offset < 0 || length < 0) {
      throw new ExpoError('ERR_FILE_READ', 'Offset and length must be non-negative');
    }
    if (length === 0) {
      return new Uint8Array(0);
    }
    if (isAsset(uri)) {
      const slice = this.assets.read(uri).subarray(offset, offset + length);
      const copy = new Uint8Array(slice.byteLength);
      copy.set(slice);
      return copy;
    }
    const path = this.resolve(uri);
    const available = Math.min(fs.statSync(path).size - offset, length);
    if (available <= 0) {
      return new Uint8Array(0);
    }
    const buffer = new ArrayBuffer(available);
    const file = fs.openSync(path, fs.OpenMode.READ_ONLY);
    try {
      const count = fs.readSync(file.fd, buffer, { offset: offset });
      if (count <= 0) {
        return new Uint8Array(0);
      }
      const out = new Uint8Array(count);
      out.set(new Uint8Array(buffer, 0, count));
      return out;
    } finally {
      fs.closeSync(file);
    }
  }

  public writeBytes(uri: string, data: Uint8Array, append: boolean): void {
    const path = this.resolve(uri, true);
    const mode = append ? fs.OpenMode.APPEND : fs.OpenMode.TRUNC;
    const file = fs.openSync(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | mode);
    try {
      if (data.byteLength > 0) {
        const copy = new Uint8Array(data.byteLength);
        copy.set(data);
        const written = fs.writeSync(file.fd, copy.buffer as ArrayBuffer);
        if (written !== copy.byteLength) {
          throw new ExpoError('ERR_FILE_WRITE', 'Incomplete file write');
        }
      }
    } finally {
      fs.closeSync(file);
    }
  }

  public writeRange(uri: string, offset: number, data: Uint8Array): number {
    const path = this.resolve(uri, true);
    const clampedOffset = Math.min(offset, fs.statSync(path).size);
    if (data.byteLength === 0) {
      return clampedOffset;
    }
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    const file = fs.openSync(path, fs.OpenMode.WRITE_ONLY);
    try {
      const written = fs.writeSync(file.fd, copy.buffer as ArrayBuffer, { offset: clampedOffset });
      if (written !== copy.byteLength) {
        throw new ExpoError('ERR_FILE_WRITE', 'Incomplete file write');
      }
      return clampedOffset + written;
    } finally {
      fs.closeSync(file);
    }
  }

  public writeContent(uri: string, content: Object | null | undefined, rawOptions: Object | null | undefined): void {
    let append = false;
    let encoding = 'utf8';
    if (rawOptions !== null && rawOptions !== undefined && typeof rawOptions === 'object') {
      const opts = rawOptions as Record<string, Object>;
      if (opts['append'] === true) {
        append = true;
      }
      if (typeof opts['encoding'] === 'string') {
        encoding = opts['encoding'] as string;
      }
    }
    if (typeof content === 'string') {
      const text = content as string;
      let data: Uint8Array;
      if (text.length === 0) {
        data = new Uint8Array(0);
      } else if (encoding === 'base64') {
        data = new util.Base64Helper().decodeSync(text);
      } else {
        data = new util.TextEncoder().encodeInto(text);
      }
      this.writeBytes(uri, data, append);
      return;
    }
    const bytes = requireBytes([content as Object], 0, 'content');
    this.writeBytes(uri, bytes, append);
  }

  public prepareCopy(sourceUri: string, targetUri: string, overwrite: boolean): CopyOperation {
    const source = isAsset(sourceUri) ? sourceUri : this.resolve(sourceUri, true);
    return new CopyOperation(this.assets, source, this.resolve(targetUri, true), overwrite);
  }

  public move(sourceUri: string, targetUri: string, overwrite: boolean): string {
    const origin = this.resolve(sourceUri, true);
    const destination = this.resolve(targetUri, true);
    if (!fs.accessSync(origin)) {
      throw new ExpoError('ERR_FILE_NOT_FOUND', 'Source path does not exist');
    }
    if (origin === destination || destination.startsWith(origin + '/') || origin.startsWith(destination + '/')) {
      throw new ExpoError('ERR_FILE_URI', 'Move paths overlap');
    }
    const originIsDir = fs.lstatSync(origin).isDirectory();
    if (fs.accessSync(destination)) {
      if (!overwrite) {
        throw new ExpoError('ERR_FILE_EXISTS', 'Destination exists');
      }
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
    const nextUri = fileUri.getUriFromPath(destination);
    this.transferExplicitMime(sourceUri, nextUri, originIsDir);
    return nextUri;
  }

  public transferExplicitMime(oldUri: string, newUri: string, isDirectory: boolean): void {
    if (!isDirectory) {
      const mime = this.explicitMimeTypes.get(oldUri);
      if (mime !== undefined) {
        this.explicitMimeTypes.delete(oldUri);
        this.explicitMimeTypes.set(newUri, mime);
      }
      return;
    }
    const prefix = trimTrailingSlashes(oldUri) + '/';
    const nextPrefix = trimTrailingSlashes(newUri) + '/';
    const keysToMove: string[] = [];
    this.explicitMimeTypes.forEach((_: string, key: string) => {
      if (key.startsWith(prefix)) {
        keysToMove.push(key);
      }
    });
    for (let i = 0; i < keysToMove.length; i++) {
      const fromKey = keysToMove[i];
      const value = this.explicitMimeTypes.get(fromKey);
      this.explicitMimeTypes.delete(fromKey);
      if (value !== undefined) {
        this.explicitMimeTypes.set(nextPrefix + fromKey.substring(prefix.length), value);
      }
    }
  }

  public clearExplicitMime(uri: string, isDirectory: boolean): void {
    if (!isDirectory) {
      this.explicitMimeTypes.delete(uri);
      return;
    }
    const prefix = trimTrailingSlashes(uri) + '/';
    const keysToDelete: string[] = [];
    this.explicitMimeTypes.forEach((_: string, key: string) => {
      if (key.startsWith(prefix)) {
        keysToDelete.push(key);
      }
    });
    for (let i = 0; i < keysToDelete.length; i++) {
      this.explicitMimeTypes.delete(keysToDelete[i]);
    }
  }
}

export class ExpoFileSystemFileHandle extends SharedObject {
  private readonly runtime: FileSystemRuntime;
  private readonly uri: string;
  private readonly mode: string;
  private position: number | null = 0;

  constructor(runtime: FileSystemRuntime, uri: string, mode: string) {
    super();
    this.__expo_module_name__ = 'FileSystem';
    this.__expo_class_name__ = 'FileSystemFileHandle';
    if (mode !== 'r' && mode !== 'w' && mode !== 'rw' && mode !== 'wa' && mode !== 'wt') {
      throw new ExpoError('ERR_FILE_MODE', 'Invalid file mode');
    }
    if (uri.startsWith('asset://') && mode !== 'r') {
      throw new ExpoError('ERR_FILE_READONLY', 'Bundled assets are read-only');
    }
    const info = runtime.getInfo(uri);
    if (!info.exists || info.isDirectory !== false) {
      throw new ExpoError('ERR_FILE_NOT_FOUND', 'File does not exist');
    }
    this.runtime = runtime;
    this.uri = uri;
    this.mode = mode;
    if (mode === 'wt') {
      runtime.writeBytes(uri, new Uint8Array(0), false);
    }
    if (mode === 'wa') {
      this.position = info.size ?? 0;
    }
  }

  public getOffset(): number | null {
    return this.position;
  }

  public setOffset(value: Object | null | undefined): void {
    if (this.position === null) {
      throw new ExpoError('ERR_FILE_HANDLE_CLOSED', 'File handle is closed');
    }
    if (typeof value !== 'number' || !Number.isSafeInteger(value as number) || (value as number) < 0) {
      throw new ExpoError('ERR_FILE_OFFSET', 'Invalid offset');
    }
    this.position = value as number;
  }

  public getSize(): number | null {
    if (this.position === null) {
      return null;
    }
    const info = this.runtime.getInfo(this.uri);
    return info.exists && info.isDirectory === false ? (info.size ?? 0) : 0;
  }

  public readBytes(length: number): Uint8Array {
    if (this.position === null) {
      throw new ExpoError('ERR_FILE_HANDLE_CLOSED', 'File handle is closed');
    }
    if (this.mode !== 'r' && this.mode !== 'rw') {
      throw new ExpoError('ERR_FILE_MODE', 'Not open for reading');
    }
    if (!Number.isSafeInteger(length) || length < 0) {
      throw new ExpoError('ERR_FILE_READ', 'Invalid read length');
    }
    const result = this.runtime.readRange(this.uri, this.position, length);
    this.position += result.byteLength;
    return result;
  }

  public writeBytes(data: Uint8Array): void {
    if (this.position === null) {
      throw new ExpoError('ERR_FILE_HANDLE_CLOSED', 'File handle is closed');
    }
    if (this.mode === 'r') {
      throw new ExpoError('ERR_FILE_MODE', 'Not open for writing');
    }
    if (data.byteLength > 0) {
      this.position = this.runtime.writeRange(this.uri, this.position, data);
    }
  }

  public close(): void {
    this.position = null;
  }

  public override deallocate(): void {
    this.close();
  }
}

export class ExpoFileSystemPath extends SharedObject {
  public uri: string;
  public readonly directory: boolean;
  protected readonly runtime: FileSystemRuntime;

  constructor(runtime: FileSystemRuntime, uri: string, directory: boolean) {
    super();
    this.runtime = runtime;
    this.uri = uri;
    this.directory = directory;
  }

  public validatePath(): void {
    const info = this.runtime.getInfo(this.uri);
    if (info.exists && info.isDirectory !== this.directory) {
      throw new ExpoError(
        'ERR_FILE_TYPE',
        'Expected a ' + (this.directory ? 'directory' : 'file')
      );
    }
  }

  public getExists(): boolean {
    const info = this.runtime.getInfo(this.uri);
    return info.exists && info.isDirectory === this.directory;
  }

  public getModificationTime(): number | null {
    return this.runtime.getInfo(this.uri).modificationTime;
  }

  public getCreationTime(): number | null {
    return this.runtime.getInfo(this.uri).creationTime;
  }

  public create(options: Object | null | undefined): void {
    this.runtime.create(this.uri, this.directory, options);
  }

  public delete(): void {
    this.runtime.deletePath(this.uri, this.directory);
  }

  public rename(name: string): void {
    const dest = joinChildUri(uriDirname(this.uri), name);
    this.uri = this.runtime.move(this.uri, dest, false);
  }

  public resolveTarget(destination: Object | null | undefined): string {
    if (!(destination instanceof ExpoFileSystemPath)) {
      throw new ExpoError('ERR_FILE_DESTINATION', 'Expected a File or Directory instance');
    }
    const dest = destination as ExpoFileSystemPath;
    this.validatePath();
    dest.validatePath();
    if (this.directory && !dest.directory) {
      throw new ExpoError('ERR_FILE_TYPE', 'Cannot copy or move a directory to a file');
    }
    if (!this.directory && dest.directory && !dest.getExists()) {
      throw new ExpoError('ERR_FILE_NOT_FOUND', 'Destination directory does not exist');
    }
    return dest.directory && dest.getExists()
      ? joinChildUri(dest.uri, uriBasename(this.uri))
      : dest.uri;
  }

  public copySync(destination: Object | null | undefined, options: Object | null | undefined): void {
    const target = this.resolveTarget(destination);
    this.runtime.prepareCopy(this.uri, target, readOverwriteOption(options)).copySync();
  }

  public async copy(destination: Object | null | undefined, options: Object | null | undefined): Promise<void> {
    const target = this.resolveTarget(destination);
    await this.runtime.prepareCopy(this.uri, target, readOverwriteOption(options)).copy();
  }

  public moveSync(destination: Object | null | undefined, options: Object | null | undefined): void {
    const target = this.resolveTarget(destination);
    this.uri = this.runtime.move(this.uri, target, readOverwriteOption(options));
  }

  public async move(destination: Object | null | undefined, options: Object | null | undefined): Promise<void> {
    this.moveSync(destination, options);
  }
}

export class ExpoFileSystemFile extends ExpoFileSystemPath {
  constructor(runtime: FileSystemRuntime, uri: string) {
    super(runtime, uri, false);
    this.__expo_module_name__ = 'FileSystem';
    this.__expo_class_name__ = 'FileSystemFile';
  }

  public getSize(): number {
    const info = this.runtime.getInfo(this.uri);
    return info.exists && info.isDirectory === false ? (info.size ?? 0) : 0;
  }

  public getMd5(): string | null {
    return this.runtime.md5(this.uri);
  }

  public getType(): string {
    return this.runtime.mime(this.uri);
  }

  public getInfoObject(rawOptions: Object | null | undefined): Object {
    this.validatePath();
    const info = this.runtime.getInfo(this.uri);
    if (!info.exists) {
      return new MissingPathInfo(this.uri);
    }
    const result = new FileInfoResult(
      info.uri,
      info.isDirectory,
      info.size,
      info.modificationTime,
      info.creationTime
    );
    if (rawOptions !== null && rawOptions !== undefined && typeof rawOptions === 'object') {
      const opts = rawOptions as Record<string, Object>;
      if (opts['md5'] === true) {
        result.md5 = this.runtime.md5(this.uri);
      }
    }
    return result;
  }

  public textSync(): string {
    return this.runtime.readText(this.uri);
  }

  public base64Sync(): string {
    return this.runtime.readBase64(this.uri);
  }

  public bytesSync(): Uint8Array {
    return this.runtime.readBytes(this.uri);
  }

  public write(content: Object | null | undefined, options: Object | null | undefined): void {
    this.runtime.writeContent(this.uri, content, options);
  }

  public open(mode: string): ExpoFileSystemFileHandle {
    return new ExpoFileSystemFileHandle(this.runtime, this.uri, mode);
  }
}

export class ExpoFileSystemDirectory extends ExpoFileSystemPath {
  constructor(runtime: FileSystemRuntime, uri: string) {
    super(runtime, uri, true);
    this.__expo_module_name__ = 'FileSystem';
    this.__expo_class_name__ = 'FileSystemDirectory';
  }

  public getSize(): number | null {
    const info = this.runtime.getInfo(this.uri);
    return info.exists && info.isDirectory === true ? (info.size ?? 0) : null;
  }

  public createFile(name: string, mimeType: string | null): ExpoFileSystemFile {
    const file = new ExpoFileSystemFile(this.runtime, joinChildUri(this.uri, name));
    file.create(undefined);
    if (mimeType !== null && mimeType.trim().length > 0) {
      this.runtime.explicitMimeTypes.set(file.uri, mimeType.trim());
    }
    return file;
  }

  public createDirectory(name: string): ExpoFileSystemDirectory {
    const dir = new ExpoFileSystemDirectory(this.runtime, joinChildUri(this.uri, name));
    dir.create(undefined);
    return dir;
  }

  public listAsRecords(): FileRecordLike[] {
    return this.runtime.list(this.uri);
  }

  public getInfoObject(): Object {
    this.validatePath();
    const info = this.runtime.getInfo(this.uri);
    if (!info.exists) {
      return new MissingPathInfo(this.uri);
    }
    const records = this.runtime.list(this.uri);
    const files: string[] = [];
    for (let i = 0; i < records.length; i++) {
      files.push(uriBasename(records[i].uri));
    }
    return new DirectoryInfoResult(
      info.uri,
      info.isDirectory,
      info.size,
      info.modificationTime,
      info.creationTime,
      files
    );
  }
}

export class FileSystemModule extends Module {
  private readonly runtime: FileSystemRuntime;
  private isPicking: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.runtime = new FileSystemRuntime(context);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('FileSystem');
      Constant('bundleDirectory', (): string => BUNDLE_ROOT);
      Constant('documentDirectory', (): string => fileUri.getUriFromPath(this.appContext.ability.filesDir));
      Constant('cacheDirectory', (): string => fileUri.getUriFromPath(this.appContext.ability.cacheDir));
      Property('totalDiskSpace', (): number => statfs.getTotalSizeSync(this.appContext.ability.filesDir));
      Property('availableDiskSpace', (): number => statfs.getFreeSizeSync(this.appContext.ability.filesDir));
      Function('info', (args: Object[]): SimplePathInfo => {
        try {
          const meta = this.runtime.getInfo(args[0] as string);
          return new SimplePathInfo(meta.exists, meta.exists ? meta.isDirectory : null);
        } catch {
          return new SimplePathInfo(false, null);
        }
      });
      Function('rawInfo', (args: Object[]): FileRecordLike => {
        return this.runtime.getInfo(args[0] as string);
      });
      Function('writeBytesDirect', (args: Object[]): null => {
        const uri = args[0] as string;
        const bytes = requireBytes(args, 1, 'data');
        const append = args.length > 2 && args[2] === true;
        this.runtime.writeBytes(uri, bytes, append);
        return null;
      });
      AsyncFunction('copyDirectAsync', async (args: Object[]): Promise<null> => {
        const from = args[0] as string;
        const to = args[1] as string;
        const overwrite = args.length > 2 && args[2] === true;
        await this.runtime.prepareCopy(from, to, overwrite).copy();
        return null;
      });
      Function('moveDirect', (args: Object[]): string => {
        const from = args[0] as string;
        const to = args[1] as string;
        const overwrite = args.length > 2 && args[2] === true;
        return this.runtime.move(from, to, overwrite);
      });
      Function('deleteDirect', (args: Object[]): null => {
        const uri = args[0] as string;
        const isDir = args.length > 1 && args[1] === true;
        this.runtime.deletePath(uri, isDir);
        return null;
      });
      AsyncFunction('pickDirectoryAsync', async (args: Object[]): Promise<ExpoFileSystemDirectory> => {
        if (!canIUse('SystemCapability.FileManagement.UserFileService.FolderSelection')) {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'Directory selection requires SystemCapability.FileManagement.UserFileService.FolderSelection.'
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
          if (args.length > 0 && typeof args[0] === 'string' && (args[0] as string).length > 0) {
            options.defaultFilePathUri = args[0] as string;
          }
          const selected = await new picker.DocumentViewPicker(this.appContext.ability).select(options);
          if (!selected || selected.length === 0) {
            throw new ExpoError('ERR_DIRECTORY_PICKER_CANCELLED', 'Directory selection cancelled');
          }
          const pickedUri = selected[0];
          try {
            const pickedPath = trimTrailingSlashes(new fileUri.FileUri(pickedUri).path);
            this.runtime.addAllowedRoot(pickedPath);
          } catch (error) {
            throw new ExpoError('ERR_FILE_URI', 'Invalid picked directory URI: ' + (error as Error).message);
          }
          return new ExpoFileSystemDirectory(this.runtime, pickedUri);
        } finally {
          this.isPicking = false;
        }
      });
      AsyncFunction('pickFileAsync', async (args: Object[]): Promise<Object> => {
        const arg0: Object | undefined = args.length > 0 ? args[0] : undefined;
        return await this.pickFiles(arg0);
      });

      Class('FileSystemFileHandle', () => {
        Property(
          'offset',
          (args: Object[]): number | null => (args[0] as ExpoFileSystemFileHandle).getOffset(),
          (args: Object[]): void => {
            (args[0] as ExpoFileSystemFileHandle).setOffset(args.length > 1 ? args[1] : null);
          }
        );
        Property('size', (args: Object[]): number | null => (args[0] as ExpoFileSystemFileHandle).getSize());
        Function('close', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFileHandle).close();
          return null;
        });
        Function('readBytes', (args: Object[]): Uint8Array => {
          const self = args[0] as ExpoFileSystemFileHandle;
          const length = args.length > 1 ? (args[1] as number) : 0;
          return self.readBytes(length);
        });
        Function('writeBytes', (args: Object[]): null => {
          const self = args[0] as ExpoFileSystemFileHandle;
          const data = requireBytes(args, 1, 'bytes');
          self.writeBytes(data);
          return null;
        });
      });

      Class('FileSystemFile', () => {
        Constructor((args: Object[]): ExpoFileSystemFile => {
          const uri = args.length > 0 ? (args[0] as string) : '';
          return new ExpoFileSystemFile(this.runtime, uri);
        });
        Property('uri', (args: Object[]): string => (args[0] as ExpoFileSystemFile).uri);
        Property('exists', (args: Object[]): boolean => (args[0] as ExpoFileSystemFile).getExists());
        Property('size', (args: Object[]): number => (args[0] as ExpoFileSystemFile).getSize());
        Property('modificationTime', (args: Object[]): number | null => (args[0] as ExpoFileSystemFile).getModificationTime());
        Property('lastModified', (args: Object[]): number | null => (args[0] as ExpoFileSystemFile).getModificationTime());
        Property('creationTime', (args: Object[]): number | null => (args[0] as ExpoFileSystemFile).getCreationTime());
        Property('md5', (args: Object[]): string | null => (args[0] as ExpoFileSystemFile).getMd5());
        Property('type', (args: Object[]): string => (args[0] as ExpoFileSystemFile).getType());
        Property('contentUri', (args: Object[]): string => (args[0] as ExpoFileSystemFile).uri);
        Function('validatePath', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).validatePath();
          return null;
        });
        Function('create', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).create(args.length > 1 ? args[1] : undefined);
          return null;
        });
        Function('delete', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).delete();
          return null;
        });
        Function('rename', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).rename(args[1] as string);
          return null;
        });
        Function('info', (args: Object[]): Object => {
          return (args[0] as ExpoFileSystemFile).getInfoObject(args.length > 1 ? args[1] : undefined);
        });
        Function('copySync', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).copySync(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        AsyncFunction('copy', async (args: Object[]): Promise<null> => {
          await (args[0] as ExpoFileSystemFile).copy(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        Function('moveSync', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).moveSync(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        AsyncFunction('move', async (args: Object[]): Promise<null> => {
          await (args[0] as ExpoFileSystemFile).move(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        Function('textSync', (args: Object[]): string => (args[0] as ExpoFileSystemFile).textSync());
        AsyncFunction('text', async (args: Object[]): Promise<string> => (args[0] as ExpoFileSystemFile).textSync());
        Function('base64Sync', (args: Object[]): string => (args[0] as ExpoFileSystemFile).base64Sync());
        AsyncFunction('base64', async (args: Object[]): Promise<string> => (args[0] as ExpoFileSystemFile).base64Sync());
        Function('bytesSync', (args: Object[]): Uint8Array => (args[0] as ExpoFileSystemFile).bytesSync());
        AsyncFunction('bytes', async (args: Object[]): Promise<Uint8Array> => (args[0] as ExpoFileSystemFile).bytesSync());
        Function('write', (args: Object[]): null => {
          (args[0] as ExpoFileSystemFile).write(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        Function('open', (args: Object[]): ExpoFileSystemFileHandle => {
          const mode = args.length > 1 && typeof args[1] === 'string' ? (args[1] as string) : 'rw';
          return (args[0] as ExpoFileSystemFile).open(mode);
        });
      });

      Class('FileSystemDirectory', () => {
        Constructor((args: Object[]): ExpoFileSystemDirectory => {
          const uri = args.length > 0 ? (args[0] as string) : '';
          return new ExpoFileSystemDirectory(this.runtime, uri);
        });
        Property('uri', (args: Object[]): string => (args[0] as ExpoFileSystemDirectory).uri);
        Property('exists', (args: Object[]): boolean => (args[0] as ExpoFileSystemDirectory).getExists());
        Property('size', (args: Object[]): number | null => (args[0] as ExpoFileSystemDirectory).getSize());
        Property('modificationTime', (args: Object[]): number | null => (args[0] as ExpoFileSystemDirectory).getModificationTime());
        Property('creationTime', (args: Object[]): number | null => (args[0] as ExpoFileSystemDirectory).getCreationTime());
        Function('validatePath', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).validatePath();
          return null;
        });
        Function('create', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).create(args.length > 1 ? args[1] : undefined);
          return null;
        });
        Function('delete', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).delete();
          return null;
        });
        Function('rename', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).rename(args[1] as string);
          return null;
        });
        Function('info', (args: Object[]): Object => {
          return (args[0] as ExpoFileSystemDirectory).getInfoObject();
        });
        Function('copySync', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).copySync(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        AsyncFunction('copy', async (args: Object[]): Promise<null> => {
          await (args[0] as ExpoFileSystemDirectory).copy(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        Function('moveSync', (args: Object[]): null => {
          (args[0] as ExpoFileSystemDirectory).moveSync(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        AsyncFunction('move', async (args: Object[]): Promise<null> => {
          await (args[0] as ExpoFileSystemDirectory).move(args[1], args.length > 2 ? args[2] : undefined);
          return null;
        });
        Function('listAsRecords', (args: Object[]): FileRecordLike[] => {
          return (args[0] as ExpoFileSystemDirectory).listAsRecords();
        });
        Function('createFile', (args: Object[]): ExpoFileSystemFile => {
          const name = args[1] as string;
          const mimeType = args.length > 2 && typeof args[2] === 'string' ? (args[2] as string) : null;
          return (args[0] as ExpoFileSystemDirectory).createFile(name, mimeType);
        });
        Function('createDirectory', (args: Object[]): ExpoFileSystemDirectory => {
          return (args[0] as ExpoFileSystemDirectory).createDirectory(args[1] as string);
        });
      });

      Class('FileSystemWatcher', () => {
        Constructor((args: Object[]): ExpoFileSystemWatcher => {
          const resolved = this.runtime.resolve(args[0]);
          let debounceMs = 0;
          if (args.length > 1 && args[1] !== null && args[1] !== undefined && typeof args[1] === 'object') {
            const opts = args[1] as Record<string, Object>;
            if (typeof opts['debounce'] === 'number') {
              debounceMs = opts['debounce'] as number;
            }
          }
          return new ExpoFileSystemWatcher(resolved, debounceMs);
        });
        Function('start', (args: Object[]): null => {
          (args[0] as ExpoFileSystemWatcher).start();
          return null;
        });
        Function('stop', (args: Object[]): null => {
          (args[0] as ExpoFileSystemWatcher).stop();
          return null;
        });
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
      for (let i = 0; i < selected.length; i++) {
        const srcUri = selected[i];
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
          } catch {
            // Ignore cleanup failure for non-existent destination.
          }
          try {
            if (fs.accessSync(itemDir)) {
              fs.rmdirSync(itemDir);
            }
          } catch {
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
}
