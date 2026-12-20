import { NativeModule } from 'expo-modules-core';
import type { ReadingOptions, WritingOptions, DeletingOptions, RelocatingOptions, MakeDirectoryOptions } from './FileSystem.types';
import type { FileSystemEvents } from './types';
declare class LegacyStorage extends NativeModule<FileSystemEvents> {
    private tasks;
    downloadResumableStartAsync(url: string, uri: string, id: string, options?: {
        headers?: Record<string, string>;
        md5?: boolean;
    }, resumeData?: string): Promise<{
        md5?: string | null | undefined;
        mimeType: string | null;
        status?: number | undefined;
        headers?: Record<string, string> | undefined;
        uri: string;
    } | undefined>;
    downloadResumablePauseAsync(id: string): Promise<{
        resumeData: string;
    }>;
    networkTaskCancelAsync(id: string): Promise<void>;
    uploadTaskStartAsync(url: string, uri: string, id: string, options?: import('../NetworkTasks.types').UploadOptions): Promise<import("..").UploadResult>;
    documentDirectory: string;
    cacheDirectory: string;
    bundleDirectory: string;
    downloadAsync(url: string, uri: string, options?: {
        headers?: Record<string, string>;
        md5?: boolean;
    }): Promise<{
        md5?: string | undefined;
        uri: string;
        status: number;
        headers: Record<string, string>;
        mimeType: string | null;
    }>;
    uploadAsync(url: string, uri: string, options?: import('../NetworkTasks.types').UploadOptions): Promise<import("..").UploadResult>;
    getInfoAsync(uri: string, options?: {
        md5?: boolean;
    }): Promise<{
        exists: boolean;
        uri: string;
        isDirectory: boolean;
    } | {
        modificationTime: number;
        md5?: string | null | undefined;
        size: number;
        exists: boolean;
        uri: string;
        isDirectory: boolean | null;
        creationTime: number | null;
    }>;
    readAsStringAsync(uri: string, options?: ReadingOptions): Promise<string>;
    writeAsStringAsync(uri: string, data: string, options?: WritingOptions): Promise<void>;
    deleteAsync(uri: string, options?: DeletingOptions): Promise<void>;
    private relocateLegacy;
    moveAsync({ from, to }: RelocatingOptions): Promise<void>;
    copyAsync({ from, to }: RelocatingOptions): Promise<void>;
    makeDirectoryAsync(uri: string, options?: MakeDirectoryOptions): Promise<void>;
    readDirectoryAsync(uri: string): Promise<string[]>;
    getFreeDiskStorageAsync(): Promise<number>;
    getTotalDiskCapacityAsync(): Promise<number>;
}
declare const _default: LegacyStorage;
export default _default;
//# sourceMappingURL=ExponentFileSystem.harmony.d.ts.map