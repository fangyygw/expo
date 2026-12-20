import { EventEmitter, type EventSubscription } from 'expo-modules-core';
import type { DirectoryCreateOptions } from './Directory.types';
import type { FileCreateOptions, FileWriteOptions, RelocationOptions } from './File.types';
import type { PickFileOptions } from './File.types';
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
declare class Entry {
    uri: string;
    protected directory: boolean;
    constructor(uri: string, directory: boolean);
    validatePath(): void;
    get exists(): boolean;
    get size(): number | null;
    get modificationTime(): number | null;
    get creationTime(): number | null;
    create(options?: DirectoryCreateOptions | FileCreateOptions): void;
    delete(): void;
    rename(name: string): void;
    private target;
    moveSync(destination: Entry, options?: RelocationOptions): void;
    move(destination: Entry, options?: RelocationOptions): Promise<void>;
    copySync(destination: Entry, options?: RelocationOptions): void;
    copy(destination: Entry, options?: RelocationOptions): Promise<void>;
}
declare class Handle {
    private file;
    private mode;
    private position;
    constructor(file: FileSystemFile, mode: string);
    close(): void;
    get offset(): number | null;
    set offset(value: number | null);
    get size(): number | null;
    readBytes(length: number): Uint8Array<ArrayBuffer>;
    writeBytes(data: Uint8Array): void;
}
declare class FileSystemFile extends Entry {
    constructor(uri: string);
    get size(): number;
    get contentUri(): string;
    get lastModified(): number | null;
    get md5(): string | null;
    get type(): string;
    info(options?: {
        md5?: boolean;
    }): {
        exists: boolean;
        uri: string;
    } | {
        md5?: string | null | undefined;
        exists: boolean;
        uri: string;
        isDirectory: boolean | null;
        size: number | null;
        modificationTime: number | null;
        creationTime: number | null;
    };
    textSync(): string;
    text(): Promise<string>;
    base64Sync(): string;
    base64(): Promise<string>;
    bytesSync(): Uint8Array<ArrayBuffer>;
    bytes(): Promise<Uint8Array<ArrayBuffer>>;
    write(content: string | Uint8Array, options?: FileWriteOptions): void;
    open(mode?: string): Handle;
}
declare class FileSystemDirectory extends Entry {
    constructor(uri: string);
    get size(): number | null;
    createFile(name: string, mimeType?: string | null): FileSystemFile;
    createDirectory(name: string): FileSystemDirectory;
    listAsRecords(): Metadata[];
    info(): {
        exists: boolean;
        uri: string;
    } | {
        files: string[];
        exists: boolean;
        uri: string;
        isDirectory: boolean | null;
        size: number | null;
        modificationTime: number | null;
        creationTime: number | null;
    };
}
declare class FileSystemWatcher extends EventEmitter<{
    change: (event: NativeFileSystemWatcherEvent) => void;
}> {
    private uri;
    private options;
    private token?;
    private subscription?;
    private pending;
    constructor(uri: string, options: WatchOptions);
    start(): void;
    stop(): void;
}
export declare function copyDirectAsync(from: string, to: string, overwrite: boolean): Promise<void>;
export declare function moveDirect(from: string, to: string, overwrite: boolean): string;
export declare function rawInfo(uri: string): Metadata;
declare const _default: {
    FileSystemWatcher: typeof FileSystemWatcher;
    pickDirectoryAsync(initialUri?: string): Promise<FileSystemDirectory>;
    pickFileAsync(options?: PickFileOptions): Promise<PickedFileRecord | PickedFileRecord[]>;
    FileSystemDirectory: typeof FileSystemDirectory;
    FileSystemFile: typeof FileSystemFile;
    documentDirectory: string;
    cacheDirectory: string;
    bundleDirectory: string;
    totalDiskSpace: number;
    availableDiskSpace: number;
    info: (uri: string) => {
        exists: boolean;
        isDirectory: boolean | null;
    };
    FileSystemUploadTask: typeof import("./internal/HarmonyTransfers").HarmonyUpload;
    FileSystemDownloadTask: new () => import("./internal/HarmonyTransfers").DownloadHandle;
    addListener(type: "downloadProgress", listener: (result: {
        uuid: string;
        data: import("./NetworkTasks.types").DownloadProgress;
    }) => void): EventSubscription;
    cancelDownloadAsync(id: string): void;
    downloadFileAsync(url: string, destination: import("./internal/HarmonyTransfers").Destination, options?: import("./NetworkTasks.types").DownloadOptions, id?: string): Promise<string | null>;
};
export default _default;
//# sourceMappingURL=ExpoFileSystem.harmony.d.ts.map