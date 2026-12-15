import { fileIo as fs, fileUri, WatchEvent } from '@kit.CoreFileKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class Change {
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

export function startWatcher(context: ExpoModuleContext, root: string, channel: string): number {
  const directory = fs.statSync(root).isDirectory();
  const known: Set<string> = new Set();
  if (directory) {
    fs.listFileSync(root).forEach((entry: string) => {
      const child = root + '/' + entry;
      if (fs.accessSync(child) && fs.statSync(child).isDirectory()) {
        known.add(child);
      }
    });
  }
  const moved: Map<number, Change> = new Map();
  let active = true;
  const emit = (change: Change): void => {
    if (active) {
      context.emit('expo:FileSystem:' + channel, change);
    }
  };
  const watcher = fs.createWatcher(root, 0xfca, (event: WatchEvent) => {
    const flags = event.event;
    const name = event.fileName;
    let path = root;
    if (directory && name && name !== root && !(flags & 0xc00)) {
      path = name.startsWith('/') ? name : root + '/' + name;
    }
    let isDir = path === root ? directory : known.has(path);
    if (flags & 0x300 || flags & 0x80) {
      if (fs.accessSync(path)) {
        isDir = fs.statSync(path).isDirectory();
        if (isDir) known.add(path);
      }
    }
    if (flags & 0x640) known.delete(path);
    if (flags & 0x40) {
      const change = new Change('deleted', path, isDir, flags);
      moved.set(event.cookie, change);
      setTimeout(() => {
        if (moved.get(event.cookie) === change) {
          moved.delete(event.cookie);
          emit(change);
        }
      }, 50);
      return;
    }
    const from = moved.get(event.cookie);
    if ((flags & 0x80) && from) {
      moved.delete(event.cookie);
      from.type = 'renamed';
      from.newPath = fileUri.getUriFromPath(path);
      from.newPathIsDirectory = isDir;
      emit(from);
      return;
    }
    let type = 'modified';
    if (flags & 0x600) type = 'deleted';
    else if (flags & 0x800) type = 'renamed';
    else if (flags & 0x180) type = 'created';
    emit(new Change(type, path, isDir, flags));
  });
  watcher.start();
  return context.resources.retain('watcher', watcher, () => {
    active = false;
    moved.clear();
    watcher.stop();
  });
}
