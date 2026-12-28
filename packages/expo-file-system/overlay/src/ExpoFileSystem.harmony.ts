import { requireNativeModule } from 'expo-modules-core';

import type { PickFileOptions } from './File.types';
import { makeTransfers } from './internal/HarmonyTransfers';
import type {
  NativeFileSystemDirectory,
  NativeFileSystemFile,
  NativeFileSystemWatcher,
} from './internal/NativeFileSystem.types';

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

interface NativeFileSystemModule {
  documentDirectory: string;
  bundleDirectory: string;
  cacheDirectory: string;
  totalDiskSpace: number;
  availableDiskSpace: number;
  info(uri: string): { exists: boolean; isDirectory: boolean | null };
  rawInfo(uri: string): Metadata;
  writeBytesDirect(uri: string, data: Uint8Array, append: boolean): void;
  copyDirectAsync(from: string, to: string, overwrite: boolean): Promise<void>;
  moveDirect(from: string, to: string, overwrite: boolean): string;
  deleteDirect(uri: string, isDirectory: boolean): void;
  pickDirectoryAsync(initialUri?: string): Promise<NativeFileSystemDirectory>;
  pickFileAsync(options: {
    initialUri?: string;
    mimeTypes?: string[];
    multipleFiles?: boolean;
  }): Promise<PickedFileRecord | PickedFileRecord[]>;
  FileSystemFile: typeof NativeFileSystemFile;
  FileSystemDirectory: typeof NativeFileSystemDirectory;
  FileSystemWatcher: typeof NativeFileSystemWatcher;
}

const storage = requireNativeModule<NativeFileSystemModule>('FileSystem');

const transfers = makeTransfers({
  isDirectory: (uri) => storage.rawInfo(uri).isDirectory === true,
  exists: (uri) => storage.rawInfo(uri).exists,
  size: (uri) => storage.rawInfo(uri).size ?? 0,
  write: (uri, data, append) => storage.writeBytesDirect(uri, data, append),
  move: (from, to, overwrite) => storage.moveDirect(from, to, overwrite),
  remove: (uri) => storage.deleteDirect(uri, false),
});

export async function copyDirectAsync(from: string, to: string, overwrite: boolean): Promise<void> {
  await storage.copyDirectAsync(from, to, overwrite);
}

export function moveDirect(from: string, to: string, overwrite: boolean): string {
  return storage.moveDirect(from, to, overwrite);
}

export function rawInfo(uri: string): Metadata {
  return storage.rawInfo(uri);
}

export default {
  ...transfers,
  FileSystemWatcher: storage.FileSystemWatcher,
  async pickDirectoryAsync(initialUri?: string) {
    return storage.pickDirectoryAsync(initialUri);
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
  FileSystemDirectory: storage.FileSystemDirectory,
  FileSystemFile: storage.FileSystemFile,
  documentDirectory: storage.documentDirectory,
  cacheDirectory: storage.cacheDirectory,
  bundleDirectory: storage.bundleDirectory,
  get totalDiskSpace() {
    return storage.totalDiskSpace;
  },
  get availableDiskSpace() {
    return storage.availableDiskSpace;
  },
  info: (uri: string) => storage.info(uri),
};
