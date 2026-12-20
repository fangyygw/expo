import { EventEmitter, type EventSubscription } from 'expo-modules-core';
import type { DownloadOptions, DownloadProgress, UploadOptions, UploadProgress, UploadResult } from '../NetworkTasks.types';
export interface Destination {
    uri: string;
}
interface UploadFile extends Destination {
    bytesSync(): Uint8Array;
    type: string;
    exists: boolean;
}
interface Disk {
    isDirectory(uri: string): boolean;
    exists(uri: string): boolean;
    size(uri: string): number;
    write(uri: string, data: Uint8Array, append: boolean): void;
    move(from: string, to: string, overwrite: boolean): void;
    remove(uri: string): void;
}
declare class RequestTask<T> extends EventEmitter<{
    progress: (event: T) => void;
}> {
    protected xhr?: XMLHttpRequest;
    protected cancelled: boolean;
    protected perform(url: string, method: string, headers: Record<string, string>, body: FormData | ArrayBuffer | null, binary: boolean): Promise<XMLHttpRequest>;
    cancel(): void;
    release(): void;
}
export declare class HarmonyUpload extends RequestTask<UploadProgress> {
    start(url: string, file: UploadFile, options?: UploadOptions): Promise<UploadResult>;
}
export interface DownloadHandle {
    response?: {
        status: number;
        headers: Record<string, string>;
    };
    start(url: string, destination: Destination, options?: DownloadOptions): Promise<string | null>;
    pause(): {
        resumeData: string;
    };
    resume(url: string, destination: Destination, state: string, options: DownloadOptions): Promise<string | null>;
    addListener(event: 'progress', listener: (data: DownloadProgress) => void): EventSubscription;
    cancel(): void;
    release(): void;
}
export interface Transfers {
    FileSystemUploadTask: typeof HarmonyUpload;
    FileSystemDownloadTask: new () => DownloadHandle;
    addListener(type: 'downloadProgress', listener: (result: {
        uuid: string;
        data: DownloadProgress;
    }) => void): EventSubscription;
    cancelDownloadAsync(id: string): void;
    downloadFileAsync(url: string, destination: Destination, options?: DownloadOptions, id?: string): Promise<string | null>;
}
export declare function makeTransfers(disk: Disk): Transfers;
export {};
//# sourceMappingURL=HarmonyTransfers.d.ts.map