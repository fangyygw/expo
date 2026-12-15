import { fileIo as fs } from '@kit.CoreFileKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';
import { BundleAssets, isAsset } from './BundleAssets';

class Pair {
  public source: string;
  public target: string;
  constructor(source: string, target: string) {
    this.source = source;
    this.target = target;
  }
}

// Work in a sibling directory so promotion is a same-filesystem rename.
// A failed read must not delete or partially merge into the previous target.
export class CopyOperation {
  private destination: string;
  private overwrite: boolean;
  private stage: string;
  private assets: BundleAssets;
  private pending: Pair[] = [];
  private keepBackup: boolean = false;

  constructor(assets: BundleAssets, source: string, destination: string, overwrite: boolean) {
    if (source === destination || destination.startsWith(source + '/') || source.startsWith(destination + '/')) {
      throw new ExpoError('ERR_FILE_URI', 'Copy paths overlap');
    }
    if (fs.accessSync(destination) && !overwrite) throw new ExpoError('ERR_FILE_EXISTS', 'Destination exists');
    this.assets = assets;
    this.destination = destination;
    this.overwrite = overwrite;
    const parent = destination.substring(0, destination.lastIndexOf('/'));
    this.stage = fs.mkdtempSync(parent + '/.expo-copy-XXXXXX');
    this.pending.push(new Pair(source, this.stage + '/copy'));
  }

  private nextFile(): Pair | undefined {
    while (this.pending.length > 0) {
      const pair = this.pending.pop()!;
      if (isAsset(pair.source)) {
        const info = this.assets.info(pair.source);
        if (!info.exists) throw new ExpoError('ERR_FILE_NOT_FOUND', 'No such asset');
        if (!info.isDirectory) return pair;
        fs.mkdirSync(pair.target);
        for (const item of this.assets.list(pair.source)) {
          const name = decodeURIComponent(item.uri.substring(item.uri.lastIndexOf('/') + 1));
          if (!name || name.includes('/') || name === '..' || name === '.') {
            throw new ExpoError('ERR_FILE_URI', 'Invalid asset name');
          }
          this.pending.push(new Pair(item.uri, pair.target + '/' + name));
        }
      } else {
        const stat = fs.lstatSync(pair.source);
        if (stat.isFile()) return pair;
        if (!stat.isDirectory()) throw new ExpoError('ERR_FILE_TYPE', 'Expected a regular file or directory');
        fs.mkdirSync(pair.target);
        for (const name of fs.listFileSync(pair.source)) {
          this.pending.push(new Pair(pair.source + '/' + name, pair.target + '/' + name));
        }
      }
    }
    return undefined;
  }

  private writeAsset(target: string, bytes: Uint8Array): void {
    const file = fs.openSync(target, fs.OpenMode.WRITE_ONLY | fs.OpenMode.CREATE | fs.OpenMode.TRUNC);
    try {
      if (bytes.length && fs.writeSync(file.fd, bytes.slice().buffer as ArrayBuffer) !== bytes.length) {
        throw new ExpoError('ERR_FILE_WRITE', 'Incomplete asset copy');
      }
    } finally {
      fs.closeSync(file);
    }
  }

  private commit(): void {
    const backup = this.stage + '/previous';
    const existing = fs.accessSync(this.destination);
    if (existing) {
      if (!this.overwrite) throw new ExpoError('ERR_FILE_EXISTS', 'Destination exists');
      fs.renameSync(this.destination, backup);
      this.keepBackup = true;
    }
    try {
      fs.renameSync(this.stage + '/copy', this.destination);
      this.keepBackup = false;
    } catch (error) {
      if (existing) {
        fs.renameSync(backup, this.destination);
        this.keepBackup = false;
      }
      throw error as Error;
    }
  }

  public copySync(): void {
    try {
      let pair = this.nextFile();
      while (pair) {
        if (isAsset(pair.source)) this.writeAsset(pair.target, this.assets.read(pair.source));
        else fs.copyFileSync(pair.source, pair.target);
        pair = this.nextFile();
      }
      this.commit();
    } finally {
      if (!this.keepBackup) fs.rmdirSync(this.stage);
    }
  }

  public async copy(): Promise<void> {
    try {
      let pair = this.nextFile();
      while (pair) {
        if (isAsset(pair.source)) this.writeAsset(pair.target, await this.assets.readAsync(pair.source));
        else await fs.copyFile(pair.source, pair.target);
        pair = this.nextFile();
      }
      this.commit();
    } finally {
      if (!this.keepBackup) fs.rmdirSync(this.stage);
    }
  }
}
