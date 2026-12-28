import { fileIo as fs, fileUri, WatchEvent } from '@kit.CoreFileKit';
import { SharedObject } from '@expo-rnoh/expo-modules-core';

class WatchChange {
  public type: string;
  public path: string;
  public isDirectory: boolean;
  public nativeEventFlags: number;
  public newPath?: string;
  public newPathIsDirectory?: boolean;

  constructor(type: string, path: string, directory: boolean, flags: number) {
    this.type = type;
    this.path = fileUri.getUriFromPath(path);
    this.isDirectory = directory;
    this.nativeEventFlags = flags;
  }
}

export class ExpoFileSystemWatcher extends SharedObject {
  private readonly root: string;
  private readonly debounceMs: number;
  private watcher: fs.Watcher | null = null;
  private known: Set<string> = new Set();
  private moved: Map<number, WatchChange> = new Map();
  private pending: Map<string, number> = new Map();
  private active: boolean = false;

  constructor(root: string, debounceMs: number) {
    super();
    this.__expo_module_name__ = 'FileSystem';
    this.__expo_class_name__ = 'FileSystemWatcher';
    this.root = root;
    this.debounceMs = debounceMs > 0 ? debounceMs : 0;
  }

  private emitChange(change: WatchChange): void {
    if (!this.active) {
      return;
    }
    if (this.debounceMs <= 0 || change.type !== 'modified') {
      const existing = this.pending.get(change.path);
      if (existing !== undefined) {
        clearTimeout(existing);
        this.pending.delete(change.path);
      }
      this.emit('change', change);
      return;
    }
    const existing = this.pending.get(change.path);
    if (existing !== undefined) {
      clearTimeout(existing);
    }
    const timerId = setTimeout(() => {
      this.pending.delete(change.path);
      if (this.active) {
        this.emit('change', change);
      }
    }, this.debounceMs);
    this.pending.set(change.path, timerId);
  }

  public start(): void {
    if (this.watcher !== null) {
      return;
    }
    const directory = fs.statSync(this.root).isDirectory();
    this.known.clear();
    if (directory) {
      const entries = fs.listFileSync(this.root);
      for (let i = 0; i < entries.length; i++) {
        const child = this.root + '/' + entries[i];
        if (fs.accessSync(child) && fs.statSync(child).isDirectory()) {
          this.known.add(child);
        }
      }
    }
    this.active = true;
    const watcher = fs.createWatcher(this.root, 0xfca, (event: WatchEvent) => {
      const flags = event.event;
      const name = event.fileName;
      let path = this.root;
      if (directory && name && name !== this.root && (flags & 0xc00) === 0) {
        path = name.startsWith('/') ? name : this.root + '/' + name;
      }
      let isDir = path === this.root ? directory : this.known.has(path);
      if ((flags & 0x300) !== 0 || (flags & 0x80) !== 0) {
        if (fs.accessSync(path)) {
          isDir = fs.statSync(path).isDirectory();
          if (isDir) {
            this.known.add(path);
          }
        }
      }
      if ((flags & 0x640) !== 0) {
        this.known.delete(path);
      }
      if ((flags & 0x40) !== 0) {
        const change = new WatchChange('deleted', path, isDir, flags);
        this.moved.set(event.cookie, change);
        setTimeout(() => {
          if (this.moved.get(event.cookie) === change) {
            this.moved.delete(event.cookie);
            this.emitChange(change);
          }
        }, 50);
        return;
      }
      const from = this.moved.get(event.cookie);
      if ((flags & 0x80) !== 0 && from !== undefined) {
        this.moved.delete(event.cookie);
        from.type = 'renamed';
        from.newPath = fileUri.getUriFromPath(path);
        from.newPathIsDirectory = isDir;
        this.emitChange(from);
        return;
      }
      let type = 'modified';
      if ((flags & 0x600) !== 0) {
        type = 'deleted';
      } else if ((flags & 0x800) !== 0) {
        type = 'renamed';
      } else if ((flags & 0x180) !== 0) {
        type = 'created';
      }
      this.emitChange(new WatchChange(type, path, isDir, flags));
    });
    watcher.start();
    this.watcher = watcher;
  }

  public stop(): void {
    this.active = false;
    this.pending.forEach((timerId: number) => {
      clearTimeout(timerId);
    });
    this.pending.clear();
    this.moved.clear();
    this.known.clear();
    const watcher = this.watcher;
    this.watcher = null;
    if (watcher !== null) {
      try {
        watcher.stop();
      } catch {
        // Ignore teardown failures after delete/rename.
      }
    }
  }

  public override deallocate(): void {
    this.stop();
  }
}
