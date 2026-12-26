import { EventEmitter, uuid, type EventSubscription, requireNativeModule } from 'expo-modules-core';

import type { DirectoryCreateOptions } from './Directory.types';
import type { FileCreateOptions, FileWriteOptions, RelocationOptions } from './File.types';
import { makeTransfers } from './internal/HarmonyTransfers';
import type { PickFileOptions } from './File.types';
import { PathUtilities } from './pathUtilities';

import type { NativeFileSystemWatcherEvent } from './internal/NativeFileSystem.types';
import type { WatchOptions } from './FileSystemWatcher.types';

type Metadata = {
  exists: boolean;
  uri: string;
  isDirectory: boolean | null;
  size: number | null;
  modificationTime: number | null;
  creationTime: number | null;
};

type PickedFileRecord = {
  uri: string;
  name: string;
};

interface Storage {
  documentDirectory: string;
  bundleDirectory: string;
  copyAsync(uri: string, target: string, move: false, overwrite: boolean): Promise<void>;
  cacheDirectory: string;
  freeSpace(): number;
  md5(uri: string): string | null;
  mime(uri: string): string;
  startWatching(uri: string, key: string): number;
  stopWatching(id: number): void;
  addListener(
    key: string,
    callback: (value: NativeFileSystemWatcherEvent) => void
  ): EventSubscription;
  totalSpace(): number;
  readRange(uri: string, offset: number, length: number): number[];
  writeRange(uri: string, offset: number, data: number[]): number;
  info(uri: string): Metadata;
  create(
    uri: string,
    directory: boolean,
    options: DirectoryCreateOptions | FileCreateOptions
  ): void;
  list(uri: string): Metadata[];
  delete(uri: string, directory: boolean): void;
  read(uri: string, format: 'utf8' | 'base64'): string;
  read(uri: string, format: 'bytes'): number[];
  write(uri: string, data: string | number[], format: string, append: boolean): void;
  relocate(uri: string, target: string, move: boolean, overwrite: boolean): string;
  pickDirectoryAsync(initialUri?: string): Promise<string>;
  pickFileAsync(options: {
    initialUri?: string;
    mimeTypes?: string[];
    multipleFiles?: boolean;
  }): Promise<PickedFileRecord | PickedFileRecord[]>;
}

const storage = requireNativeModule<Storage>('FileSystem');

const explicitMimeTypes = new Map<string, string>();

function transferExplicitMime(oldUri: string, newUri: string, isDirectory: boolean) {
  if (!isDirectory) {
    const mime = explicitMimeTypes.get(oldUri);
    if (mime !== undefined) {
      explicitMimeTypes.delete(oldUri);
      explicitMimeTypes.set(newUri, mime);
    }
    return;
  }
  const prefix = oldUri.replace(/\/+$/, '') + '/';
  const nextPrefix = newUri.replace(/\/+$/, '') + '/';
  const updates: [string, string][] = [];
  for (const key of explicitMimeTypes.keys()) {
    if (key.startsWith(prefix)) {
      updates.push([key, nextPrefix + key.slice(prefix.length)]);
    }
  }
  for (const [fromKey, toKey] of updates) {
    const value = explicitMimeTypes.get(fromKey);
    explicitMimeTypes.delete(fromKey);
    if (value !== undefined) {
      explicitMimeTypes.set(toKey, value);
    }
  }
}

function clearExplicitMime(uri: string, isDirectory: boolean) {
  if (!isDirectory) {
    explicitMimeTypes.delete(uri);
    return;
  }
  const prefix = uri.replace(/\/+$/, '') + '/';
  for (const key of Array.from(explicitMimeTypes.keys())) {
    if (key.startsWith(prefix)) {
      explicitMimeTypes.delete(key);
    }
  }
}

function child(parent: string, name: string) {
  if (!name || name === '.' || name === '..' || /[\\/]/.test(name)) {
    throw new TypeError('Expected a single file name');
  }
  return PathUtilities.join(parent, name);
}

class Entry {
  constructor(
    public uri: string,
    protected directory: boolean
  ) {}

  validatePath() {
    const info = storage.info(this.uri);
    if (info.exists && info.isDirectory !== this.directory) {
      throw new TypeError('Expected a ' + (this.directory ? 'directory' : 'file'));
    }
  }

  get exists() {
    const info = storage.info(this.uri);
    return info.exists && info.isDirectory === this.directory;
  }

  get size(): number | null {
    const info = storage.info(this.uri);
    return info.exists ? info.size : null;
  }

  get modificationTime() {
    return storage.info(this.uri).modificationTime;
  }

  get creationTime() {
    return storage.info(this.uri).creationTime;
  }

  create(options: DirectoryCreateOptions | FileCreateOptions = {}) {
    storage.create(this.uri, this.directory, options);
    if (!this.directory) {
      explicitMimeTypes.delete(this.uri);
    }
  }

  delete() {
    storage.delete(this.uri, this.directory);
    clearExplicitMime(this.uri, this.directory);
  }

  rename(name: string) {
    const oldUri = this.uri;
    const dest = child(PathUtilities.dirname(this.uri), name);
    this.uri = storage.relocate(this.uri, dest, true, false);
    transferExplicitMime(oldUri, this.uri, this.directory);
  }

  private target(destination: Entry) {
    this.validatePath();
    destination.validatePath();
    if (this.directory && !destination.directory)
      throw new TypeError('Cannot copy or move a directory to a file');
    if (!this.directory && destination.directory && !destination.exists)
      throw new Error('Destination directory does not exist');
    return destination.directory && destination.exists
      ? child(destination.uri, PathUtilities.basename(this.uri))
      : destination.uri;
  }

  moveSync(destination: Entry, options: RelocationOptions = {}) {
    const oldUri = this.uri;
    this.uri = storage.relocate(this.uri, this.target(destination), true, !!options.overwrite);
    transferExplicitMime(oldUri, this.uri, this.directory);
  }

  async move(destination: Entry, options?: RelocationOptions) {
    this.moveSync(destination, options);
  }

  copySync(destination: Entry, options: RelocationOptions = {}) {
    storage.relocate(this.uri, this.target(destination), false, !!options.overwrite);
  }

  async copy(destination: Entry, options?: RelocationOptions) {
    await storage.copyAsync(this.uri, this.target(destination), false, !!options?.overwrite);
  }
}

class Handle {
  private position: number | null = 0;

  constructor(
    private file: FileSystemFile,
    private mode: string
  ) {
    if (!['r', 'w', 'rw', 'wa', 'wt'].includes(mode)) throw new TypeError('Invalid file mode');
    if (file.uri.startsWith('asset://') && mode !== 'r') {
      throw new Error('Bundled assets are read-only');
    }
    if (!file.exists) throw new Error('File does not exist');
    if (mode === 'wt') file.write('');
    if (mode === 'wa') this.position = file.size;
  }
  close() {
    this.position = null;
  }
  get offset() {
    return this.position;
  }
  set offset(value: number | null) {
    if (this.position == null) throw new Error('File handle is closed');
    if (value === null || !Number.isSafeInteger(value) || value < 0)
      throw new RangeError('Invalid offset');
    this.position = value;
  }
  get size() {
    return this.position === null ? null : this.file.size;
  }
  readBytes(length: number) {
    if (this.position == null) throw new Error('File handle is closed');
    if (this.mode !== 'r' && this.mode !== 'rw') throw new Error('Not open for reading');
    if (!Number.isSafeInteger(length) || length < 0) throw new RangeError('Invalid read length');
    const result = Uint8Array.from(storage.readRange(this.file.uri, this.position, length));
    this.position += result.length;
    return result;
  }
  writeBytes(data: Uint8Array) {
    if (this.position == null) throw new Error('File handle is closed');
    if (this.mode === 'r') throw new Error('Not open for writing');
    if (data && data.length)
      this.position = storage.writeRange(this.file.uri, this.position, Array.from(data));
  }
}

class FileSystemFile extends Entry {
  constructor(uri: string) {
    super(uri, false);
  }
  override get size(): number {
    const info = storage.info(this.uri);
    return info.exists && info.isDirectory === false ? (info.size ?? 0) : 0;
  }
  get contentUri() {
    return this.uri;
  }
  get lastModified() {
    return this.modificationTime;
  }
  get md5() {
    return storage.md5(this.uri);
  }
  get type() {
    if (!this.exists) {
      return '';
    }
    return explicitMimeTypes.get(this.uri) ?? storage.mime(this.uri);
  }
  info(options?: { md5?: boolean }) {
    this.validatePath();
    const info = storage.info(this.uri);
    if (!info.exists) {
      return { exists: false, uri: this.uri };
    }
    return { ...info, ...(options?.md5 ? { md5: this.md5 } : {}) };
  }
  textSync() {
    return storage.read(this.uri, 'utf8');
  }
  async text() {
    return this.textSync();
  }
  base64Sync() {
    return storage.read(this.uri, 'base64');
  }
  async base64() {
    return this.base64Sync();
  }
  bytesSync() {
    return Uint8Array.from(storage.read(this.uri, 'bytes'));
  }
  async bytes() {
    return this.bytesSync();
  }
  write(content: string | Uint8Array, options: FileWriteOptions = {}) {
    if (typeof content === 'string') {
      storage.write(this.uri, content, options.encoding ?? 'utf8', !!options.append);
    } else {
      storage.write(this.uri, Array.from(content), 'bytes', !!options.append);
    }
  }
  open(mode = 'rw') {
    return new Handle(this, mode);
  }
}

class FileSystemDirectory extends Entry {
  constructor(uri: string) {
    super(uri, true);
  }
  override get size(): number | null {
    const info = storage.info(this.uri);
    return info.exists && info.isDirectory === true ? (info.size ?? 0) : null;
  }
  createFile(name: string, mimeType?: string | null) {
    const file = new FileSystemFile(child(this.uri, name));
    file.create();
    if (mimeType && mimeType.trim().length > 0) {
      explicitMimeTypes.set(file.uri, mimeType.trim());
    }
    return file;
  }
  createDirectory(name: string) {
    const dir = new FileSystemDirectory(child(this.uri, name));
    dir.create();
    return dir;
  }
  listAsRecords() {
    return storage.list(this.uri);
  }
  info() {
    this.validatePath();
    const info = storage.info(this.uri);
    if (!info.exists) {
      return { exists: false, uri: this.uri };
    }
    return {
      ...info,
      files: this.listAsRecords().map((item) => PathUtilities.basename(item.uri)),
    };
  }
}

class FileSystemWatcher extends EventEmitter<{
  change: (event: NativeFileSystemWatcherEvent) => void;
}> {
  private token?: number;
  private subscription?: EventSubscription;
  private pending = new Map<string, ReturnType<typeof setTimeout>>();
  constructor(
    private uri: string,
    private options: WatchOptions
  ) {
    super();
  }
  start() {
    if (this.token !== undefined) return;
    const eventName = 'watch-' + uuid.v4();
    this.subscription = storage.addListener(eventName, (event) => {
      const timeout = this.options.debounce ?? 0;
      if (timeout <= 0 || event.type !== 'modified') {
        clearTimeout(this.pending.get(event.path));
        this.pending.delete(event.path);
        this.emit('change', event);
        return;
      }
      clearTimeout(this.pending.get(event.path));
      this.pending.set(
        event.path,
        setTimeout(() => {
          this.pending.delete(event.path);
          this.emit('change', event);
        }, timeout)
      );
    });
    try {
      this.token = storage.startWatching(this.uri, eventName);
    } catch (e) {
      this.stop();
      throw e;
    }
  }
  stop() {
    this.subscription?.remove();
    this.subscription = undefined;
    for (const timer of this.pending.values()) clearTimeout(timer);
    this.pending.clear();
    if (this.token !== undefined) storage.stopWatching(this.token);
    this.token = undefined;
  }
}

const transfers = makeTransfers({
  isDirectory: (uri) => storage.info(uri).isDirectory === true,
  exists: (uri) => storage.info(uri).exists,
  size: (uri) => storage.info(uri).size ?? 0,
  write: (uri, data, append) => storage.write(uri, Array.from(data), 'bytes', append),
  move: (from, to, overwrite) => storage.relocate(from, to, true, overwrite),
  remove: (uri) => storage.delete(uri, false),
});

export async function copyDirectAsync(from: string, to: string, overwrite: boolean): Promise<void> {
  await storage.copyAsync(from, to, false, overwrite);
}

export function moveDirect(from: string, to: string, overwrite: boolean): string {
  const fromInfo = storage.info(from);
  const result = storage.relocate(from, to, true, overwrite);
  transferExplicitMime(from, result, fromInfo.isDirectory === true);
  return result;
}

export function rawInfo(uri: string): Metadata {
  return storage.info(uri);
}

export default {
  ...transfers,
  FileSystemWatcher,
  async pickDirectoryAsync(initialUri?: string) {
    const uri = await storage.pickDirectoryAsync(initialUri);
    return new FileSystemDirectory(uri);
  },
  async pickFileAsync(options: PickFileOptions = {}) {
    const mimeTypes = options.mimeTypes
      ? Array.isArray(options.mimeTypes)
        ? options.mimeTypes
        : [options.mimeTypes]
      : undefined;
    return storage.pickFileAsync({
      initialUri: options.initialUri,
      mimeTypes,
      multipleFiles: !!options.multipleFiles,
    });
  },
  FileSystemDirectory,
  FileSystemFile,
  documentDirectory: storage.documentDirectory,
  cacheDirectory: storage.cacheDirectory,
  bundleDirectory: storage.bundleDirectory,
  get totalDiskSpace() {
    return storage.totalSpace();
  },
  get availableDiskSpace() {
    return storage.freeSpace();
  },
  info: (uri: string) => {
    try {
      const meta = storage.info(uri);
      return { exists: meta.exists, isDirectory: meta.exists ? meta.isDirectory : null };
    } catch {
      return { exists: false, isDirectory: null };
    }
  },
};
