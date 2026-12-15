import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class SQLiteModule extends ExpoModule {
  public name: string = 'ExpoSQLite';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['defaultDatabaseDirectory'] = fileUri.getUriFromPath(context.ability.filesDir + '/SQLite');
    this.syncMethods.set('resolvePath', (args: Object[]) => this.resolve(args[0] as string));
    this.syncMethods.set('ensureDatabasePathExistsSync', (args: Object[]) => this.ensure(args[0] as string));
    this.methods.set('ensureDatabasePathExistsAsync', async (args: Object[]) => this.ensure(args[0] as string));
    this.syncMethods.set('deleteDatabaseSync', (args: Object[]) => this.remove(args[0] as string));
    this.methods.set('deleteDatabaseAsync', async (args: Object[]) => this.remove(args[0] as string));
    this.methods.set('importAssetDatabaseAsync', async (args: Object[]): Promise<null> => {
      const dest = this.resolve(args[0] as string);
      if (fs.accessSync(dest) && args[2] !== true) return null;
      this.ensure(dest);
      const file = await fs.open(args[1] as string, fs.OpenMode.READ_ONLY);
      try {
        await fs.copyFile(file.fd, dest);
      } finally {
        await fs.close(file);
      }
      return null;
    });
  }

  private resolve(uri: string): string {
    if (uri === ':memory:') return uri;
    const path = uri.startsWith('file://') ? new fileUri.FileUri(uri).path : uri;
    const ability = this.context.ability;
    if (!(path.startsWith(ability.filesDir + '/') || path.startsWith(ability.cacheDir + '/')) ||
      path.split('/').includes('..') || path.includes('\u0000')) {
      throw new ExpoError('ERR_SQLITE_PATH', 'Expected a path in app storage');
    }
    return path;
  }

  private ensure(uri: string): null {
    const path = this.resolve(uri);
    if (path !== ':memory:') {
      const parent = path.substring(0, path.lastIndexOf('/'));
      if (!fs.accessSync(parent)) fs.mkdirSync(parent, true);
    }
    return null;
  }

  private remove(uri: string): null {
    const path = this.resolve(uri);
    if (path !== ':memory:') {
      for (const suffix of ['', '-wal', '-shm', '-journal']) {
        if (fs.accessSync(path + suffix)) fs.unlinkSync(path + suffix);
      }
    }
    return null;
  }
}
