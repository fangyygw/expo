import { NativeModule } from 'expo-modules-core';

import storage, { copyDirectAsync, moveDirect, rawInfo } from '../ExpoFileSystem.harmony';
import { PathUtilities } from '../pathUtilities';
import type {
  ReadingOptions,
  WritingOptions,
  DeletingOptions,
  RelocatingOptions,
  MakeDirectoryOptions,
} from './FileSystem.types';
import type { FileSystemEvents } from './types';

class LegacyStorage extends NativeModule<FileSystemEvents> {
  private tasks = new Map<string, { cancel(): void; pause?(): { resumeData: string } }>();

  async downloadResumableStartAsync(
    url: string,
    uri: string,
    id: string,
    options: { headers?: Record<string, string>; md5?: boolean } = {},
    resumeData?: string
  ) {
    if (this.tasks.has(id)) throw new Error('Transfer already active');
    const task = new storage.FileSystemDownloadTask();
    this.tasks.set(id, task);
    const subscription = task.addListener('progress', ({ bytesWritten, totalBytes }) =>
      this.emit('expo-file-system.downloadProgress', {
        uuid: id,
        data: { totalBytesWritten: bytesWritten, totalBytesExpectedToWrite: totalBytes },
      })
    );
    try {
      const opts = { headers: options.headers, idempotent: true };
      const saved = resumeData
        ? await task.resume(url, { uri }, resumeData, opts)
        : await task.start(url, { uri }, opts);
      if (!saved) return undefined;
      return {
        uri: saved,
        ...task.response,
        mimeType: task.response?.headers['content-type'] ?? null,
        ...(options.md5 ? { md5: new storage.FileSystemFile(saved).md5 } : {}),
      };
    } finally {
      subscription.remove();
      this.tasks.delete(id);
      task.release();
    }
  }
  async downloadResumablePauseAsync(id: string) {
    const task = this.tasks.get(id);
    if (!task?.pause) throw new Error('No active download');
    return task.pause();
  }
  async networkTaskCancelAsync(id: string) {
    this.tasks.get(id)?.cancel();
  }
  async uploadTaskStartAsync(
    url: string,
    uri: string,
    id: string,
    options: import('../NetworkTasks.types').UploadOptions = {}
  ) {
    if (this.tasks.has(id)) throw new Error('Transfer already active');
    const task = new storage.FileSystemUploadTask();
    this.tasks.set(id, task);
    const subscription = task.addListener('progress', ({ bytesSent, totalBytes }) =>
      this.emit('expo-file-system.uploadProgress', {
        uuid: id,
        data: { totalBytesSent: bytesSent, totalBytesExpectedToSend: totalBytes },
      })
    );
    try {
      return await task.start(url, new storage.FileSystemFile(uri), options);
    } finally {
      subscription.remove();
      this.tasks.delete(id);
      task.release();
    }
  }

  documentDirectory = storage.documentDirectory;
  cacheDirectory = storage.cacheDirectory;
  bundleDirectory = storage.bundleDirectory;

  async downloadAsync(
    url: string,
    uri: string,
    options: { headers?: Record<string, string>; md5?: boolean } = {}
  ) {
    const task = new storage.FileSystemDownloadTask();
    try {
      const saved = await task.start(url, { uri }, { headers: options.headers, idempotent: true });
      if (!saved) {
        throw new Error('Download did not complete');
      }
      return {
        uri: saved,
        status: task.response?.status ?? 200,
        headers: task.response?.headers ?? {},
        mimeType: task.response?.headers['content-type'] ?? null,
        ...(options.md5 ? { md5: new storage.FileSystemFile(saved).md5 ?? undefined } : {}),
      };
    } finally {
      task.release();
    }
  }

  async uploadAsync(
    url: string,
    uri: string,
    options: import('../NetworkTasks.types').UploadOptions = {}
  ) {
    const task = new storage.FileSystemUploadTask();
    try {
      return await task.start(url, new storage.FileSystemFile(uri), options);
    } finally {
      task.release();
    }
  }

  async getInfoAsync(uri: string, options: { md5?: boolean } = {}) {
    const info = rawInfo(uri);
    if (!info.exists) return { exists: false, uri, isDirectory: false };
    return {
      ...info,
      size: info.size ?? 0,
      ...(options.md5 && !info.isDirectory ? { md5: new storage.FileSystemFile(uri).md5 } : {}),
      modificationTime: (info.modificationTime ?? 0) / 1000,
    };
  }

  async readAsStringAsync(uri: string, options: ReadingOptions = {}) {
    const file = new storage.FileSystemFile(uri);
    if (options.position !== undefined || options.length !== undefined) {
      const offset = options.position ?? 0;
      const size = options.length ?? Math.max(0, file.size - offset);
      if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || offset < 0 || size < 0)
        throw new RangeError('Invalid read range');
      const handle = file.open('r');
      try {
        handle.offset = offset;
        const bytes = handle.readBytes(size);
        if (options.encoding !== 'base64') return new TextDecoder().decode(bytes);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(binary);
      } finally {
        handle.close();
      }
    }
    return options.encoding === 'base64' ? file.base64() : file.text();
  }

  async writeAsStringAsync(uri: string, data: string, options: WritingOptions = {}) {
    new storage.FileSystemFile(uri).write(data, {
      encoding: options.encoding,
      append: options.append,
    });
  }

  async deleteAsync(uri: string, options: DeletingOptions = {}) {
    const info = rawInfo(uri);
    if (options.idempotent && !info.exists) return;
    const Type = info.isDirectory ? storage.FileSystemDirectory : storage.FileSystemFile;
    new Type(uri).delete();
  }

  private async relocateLegacy(from: string, to: string, move: boolean) {
    const fromInfo = rawInfo(from);
    if (!fromInfo.exists) {
      throw new Error('Source path does not exist');
    }
    const toInfo = rawInfo(to);
    if (fromInfo.isDirectory) {
      if (toInfo.exists && !toInfo.isDirectory) {
        throw new TypeError('Cannot copy or move a directory to a file');
      }
      if (move) {
        moveDirect(from, to, true);
      } else {
        await copyDirectAsync(from, to, true);
      }
      return;
    }
    if (toInfo.exists && toInfo.isDirectory) {
      throw new TypeError('Cannot overwrite a directory with a file');
    }
    if (move) {
      moveDirect(from, to, true);
    } else {
      await copyDirectAsync(from, to, true);
    }
  }

  async moveAsync({ from, to }: RelocatingOptions) {
    return this.relocateLegacy(from, to, true);
  }

  async copyAsync({ from, to }: RelocatingOptions) {
    return this.relocateLegacy(from, to, false);
  }

  async makeDirectoryAsync(uri: string, options: MakeDirectoryOptions = {}) {
    new storage.FileSystemDirectory(uri).create(options);
  }

  async readDirectoryAsync(uri: string) {
    return new storage.FileSystemDirectory(uri)
      .listAsRecords()
      .map((item) => PathUtilities.basename(item.uri));
  }

  async getFreeDiskStorageAsync() {
    return storage.availableDiskSpace;
  }
  async getTotalDiskCapacityAsync() {
    return storage.totalDiskSpace;
  }
}

export default new LegacyStorage();
