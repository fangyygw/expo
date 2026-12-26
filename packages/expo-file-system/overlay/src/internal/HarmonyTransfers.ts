import { EventEmitter, uuid, type EventSubscription } from 'expo-modules-core';

import type {
  DownloadOptions,
  DownloadProgress,
  UploadOptions,
  UploadProgress,
  UploadResult,
} from '../NetworkTasks.types';
import { type Checkpoint, inspectRange, rangeHeaders, parseCheckpoint } from './HarmonyRange';
import { PathUtilities } from '../pathUtilities';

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
function responseHeaders(xhr: XMLHttpRequest) {
  const result: Record<string, string> = {};
  for (const line of (xhr.getAllResponseHeaders() || '').split(/\r?\n/)) {
    const split = line.indexOf(':');
    if (split > 0) result[line.slice(0, split).trim().toLowerCase()] = line.slice(split + 1).trim();
  }
  return result;
}
class RequestTask<T> extends EventEmitter<{ progress: (event: T) => void }> {
  protected xhr?: XMLHttpRequest;
  protected cancelled = false;
  protected perform(
    url: string,
    method: string,
    headers: Record<string, string>,
    body: FormData | ArrayBuffer | null,
    binary: boolean
  ) {
    return new Promise<XMLHttpRequest>((resolve, reject) => {
      if (this.cancelled) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
      const request = (this.xhr = new XMLHttpRequest());
      request.open(method, url, true);
      for (const [key, value] of Object.entries(headers)) request.setRequestHeader(key, value);
      if (binary) request.responseType = 'arraybuffer';
      const events = binary ? request : request.upload;
      events.onprogress = (event) => {
        if (binary) return;
        const totalBytes = event.lengthComputable ? event.total : -1;
        this.emit('progress', { bytesSent: event.loaded, totalBytes } as T);
      };
      request.onload = () => resolve(request);
      request.onerror = () => reject(new Error('Transfer failed'));
      request.ontimeout = () => reject(new Error('Transfer timed out'));
      request.onabort = () => reject(Object.assign(new Error('Cancelled'), { name: 'AbortError' }));
      request.send(body);
    }).finally(() => {
      this.xhr = undefined;
    });
  }
  cancel() {
    this.cancelled = true;
    this.xhr?.abort();
  }
  release() {
    this.cancel();
    this.removeAllListeners('progress');
  }
}

export class HarmonyUpload extends RequestTask<UploadProgress> {
  async start(url: string, file: UploadFile, options: UploadOptions = {}): Promise<UploadResult> {
    if (!file.exists) throw new Error('Upload file does not exist');
    const headers = { ...options.headers };
    let body: FormData | ArrayBuffer;
    if (options.uploadType === 1) {
      const form = new FormData();
      for (const [key, value] of Object.entries(options.parameters ?? {})) form.append(key, value);
      // React Native on HarmonyOS forwards `filePath` straight to @ohos.net.http MultiFormData,
      // which expects a POSIX filesystem path rather than a `file://<bundleName>/...` URI.
      const localFilePath = file.uri.startsWith('file://')
        ? decodeURIComponent(new URL(file.uri).pathname)
        : file.uri;
      form.append(options.fieldName ?? 'file', {
        uri: localFilePath,
        name: PathUtilities.basename(file.uri),
        type: options.mimeType || file.type || 'application/octet-stream',
      } as unknown as Blob);
      body = form;
    } else {
      body = file.bytesSync().slice().buffer;
      if (options.mimeType && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-type'))
        headers['Content-Type'] = options.mimeType;
    }
    const xhr = await this.perform(url, options.httpMethod ?? 'POST', headers, body, false);
    return { status: xhr.status, body: xhr.responseText, headers: responseHeaders(xhr) };
  }
}

export interface DownloadHandle {
  response?: { status: number; headers: Record<string, string> };
  start(url: string, destination: Destination, options?: DownloadOptions): Promise<string | null>;
  pause(): { resumeData: string };
  resume(
    url: string,
    destination: Destination,
    state: string,
    options: DownloadOptions
  ): Promise<string | null>;
  addListener(event: 'progress', listener: (data: DownloadProgress) => void): EventSubscription;
  cancel(): void;
  release(): void;
}
export interface Transfers {
  FileSystemUploadTask: typeof HarmonyUpload;
  FileSystemDownloadTask: new () => DownloadHandle;
  addListener(
    type: 'downloadProgress',
    listener: (result: { uuid: string; data: DownloadProgress }) => void
  ): EventSubscription;
  cancelDownloadAsync(id: string): void;
  downloadFileAsync(
    url: string,
    destination: Destination,
    options?: DownloadOptions,
    id?: string
  ): Promise<string | null>;
}
export function makeTransfers(disk: Disk): Transfers {
  class Download extends RequestTask<DownloadProgress> {
    private paused = false;
    private checkpoint?: Checkpoint;
    private temp?: string;
    response?: { status: number; headers: Record<string, string> };
    start(url: string, destination: Destination, options: DownloadOptions = {}) {
      return this.transfer(url, destination, options, { id: uuid.v4(), offset: 0 });
    }
    private async transfer(
      url: string,
      destination: Destination,
      options: DownloadOptions,
      checkpoint: Checkpoint
    ): Promise<string | null> {
      this.paused = false;
      const isDirectoryInstance =
        typeof (destination as { createDirectory?: unknown }).createDirectory === 'function';
      if (isDirectoryInstance && !disk.exists(destination.uri)) {
        throw new Error('Destination directory does not exist');
      }
      const toFolder = isDirectoryInstance || disk.isDirectory(destination.uri);
      const filename = toFolder ? new URL(url).pathname.split('/').pop() : undefined;
      if (toFolder && (!filename || /^(\.|\.\.)$|[\\/]/.test(decodeURIComponent(filename))))
        throw new Error('Missing download filename');
      const uri = filename ? PathUtilities.join(destination.uri, filename) : destination.uri;
      const resource = uuid.v5(JSON.stringify([url, uri]), '6ba7b811-9dad-11d1-80b4-00c04fd430c8');
      if (checkpoint.resource && checkpoint.resource !== resource)
        throw new Error('Download checkpoint belongs to another resource');
      checkpoint.resource = resource;
      if (!options.idempotent && disk.exists(uri)) throw new Error('Download destination exists');
      const temp = uri + '.' + checkpoint.id + '.part';
      if (checkpoint.offset && (!disk.exists(temp) || disk.size(temp) !== checkpoint.offset))
        throw new Error('The partial file has changed');
      this.temp = temp;
      this.checkpoint = checkpoint;
      const headers = options.headers ?? {};
      const fixedRange = Object.keys(headers).some((key) => /^range$/i.test(key));
      let useRanges = !fixedRange;
      try {
        while (true) {
          const request = await this.perform(
            url,
            'GET',
            useRanges ? rangeHeaders(headers, checkpoint) : headers,
            null,
            true
          );
          if (this.paused) return null;
          const meta = responseHeaders(request);
          if (useRanges && request.status === 416 && checkpoint.offset === 0) {
            useRanges = false;
            continue;
          }
          if (request.status < 200 || request.status >= 300)
            throw new Error('Download returned HTTP ' + request.status);
          const data = new Uint8Array(request.response);
          const range = useRanges
            ? inspectRange(request.status, meta, data.length, checkpoint)
            : { append: false, complete: true, total: data.length, validator: undefined };
          if (useRanges && !range.complete && !range.validator) {
            // Without a validator, concatenating requests could silently mix two representations.
            useRanges = false;
            continue;
          }
          if (!useRanges && !range.complete) throw new Error('Incomplete non-range response');
          if (!range.append) checkpoint.offset = 0;
          checkpoint.total = range.total;
          checkpoint.validator = range.validator;
          for (let i = 0; i < data.length || i === 0; i += 65536) {
            if (this.paused) return null;
            if (this.cancelled) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
            const part = data.subarray(i, i + 65536);
            disk.write(temp, part, checkpoint.offset > 0);
            checkpoint.offset += part.length;
          }
          this.emit('progress', { bytesWritten: checkpoint.offset, totalBytes: range.total });
          if (this.cancelled) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
          if (this.paused) return null;
          if (!range.complete) continue;
          this.response = {
            status: useRanges && request.status === 206 ? 200 : request.status,
            headers: meta,
          };
          disk.move(temp, uri, !!options.idempotent);
          this.temp = undefined;
          return uri;
        }
      } catch (e) {
        if (this.paused && !this.cancelled) return null;
        throw e;
      } finally {
        if (
          !this.paused ||
          this.cancelled ||
          !checkpoint.validator ||
          checkpoint.offset === checkpoint.total
        ) {
          if (disk.exists(temp)) disk.remove(temp);
          this.temp = undefined;
        }
      }
    }
    pause() {
      this.paused = true;
      const checkpoint = this.checkpoint;
      this.xhr?.abort();
      return {
        resumeData:
          checkpoint?.validator && checkpoint.offset < checkpoint.total!
            ? JSON.stringify({ version: 2, ...checkpoint })
            : 'harmony-restart-v1',
      };
    }
    resume(url: string, destination: Destination, resumeData: string, options: DownloadOptions) {
      if (resumeData === 'harmony-restart-v1') return this.start(url, destination, options);
      return this.transfer(url, destination, options, parseCheckpoint(resumeData));
    }
    override cancel() {
      super.cancel();
      if (this.temp && disk.exists(this.temp)) disk.remove(this.temp);
      this.temp = undefined;
    }
    override release() {
      if (!this.paused) super.release();
      else this.removeAllListeners('progress');
    }
  }
  const pending = new Map<string, Download>();
  const events = new EventEmitter<{
    downloadProgress: (data: { uuid: string; data: DownloadProgress }) => void;
  }>();
  return {
    FileSystemDownloadTask: Download,
    FileSystemUploadTask: HarmonyUpload,
    addListener: events.addListener.bind(events),
    cancelDownloadAsync(id: string) {
      pending.get(id)?.cancel();
    },
    async downloadFileAsync(
      url: string,
      destination: Destination,
      options: DownloadOptions = {},
      id = uuid.v4()
    ) {
      const task = new Download();
      pending.set(id, task);
      const sub = task.addListener('progress', (data) =>
        events.emit('downloadProgress', { uuid: id, data })
      );
      try {
        return await task.start(url, destination, options);
      } finally {
        sub.remove();
        pending.delete(id);
        task.release();
      }
    },
  };
}
