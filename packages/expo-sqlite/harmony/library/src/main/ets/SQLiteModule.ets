import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name
} from '@expo-rnoh/expo-modules-core';

export class SQLiteModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoSQLite');
      Constant('defaultDatabaseDirectory', (): string => context.ability.filesDir + '/SQLite');
      Function('resolvePath', (args: Object[]): string => this.resolve(this.requireArg(args, 0, 'databasePath')));
      Function('ensureDatabasePathExistsSync', (args: Object[]): null =>
        this.ensure(this.requireArg(args, 0, 'databasePath'))
      );
      AsyncFunction('ensureDatabasePathExistsAsync', async (args: Object[]): Promise<null> =>
        this.ensure(this.requireArg(args, 0, 'databasePath'))
      );
      Function('deleteDatabaseSync', (args: Object[]): null =>
        this.remove(this.requireArg(args, 0, 'databasePath'))
      );
      AsyncFunction('deleteDatabaseAsync', async (args: Object[]): Promise<null> =>
        this.remove(this.requireArg(args, 0, 'databasePath'))
      );
      AsyncFunction('importAssetDatabaseAsync', async (args: Object[]): Promise<null> => {
        const dest = this.resolve(this.requireArg(args, 0, 'databasePath'));
        if (dest === ':memory:') {
          throw new ExpoError('ERR_SQLITE_PATH', 'Cannot import asset database into :memory:');
        }
        const sourceArg = this.requireArg(args, 1, 'assetDatabasePath');
        const forceOverwrite = this.requireArg(args, 2, 'forceOverwrite') === true;
        if (this.pathExists(dest) && !forceOverwrite) {
          return null;
        }
        const source = this.resolveSourceUri(sourceArg);
        this.ensure(dest);
        let file: fs.File;
        try {
          file = await fs.open(source, fs.OpenMode.READ_ONLY);
        } catch (error) {
          throw new ExpoError('ERR_SQLITE_OPEN', 'Unable to open asset database: ' + String(error));
        }
        try {
          const stat = await fs.stat(file.fd);
          if (!stat.isFile()) {
            throw new ExpoError('ERR_SQLITE_OPEN', 'Asset database source is not a regular file');
          }
          if (forceOverwrite) {
            this.removeSidecars(dest);
          }
          await fs.copyFile(file.fd, dest);
        } catch (error) {
          if (error instanceof ExpoError) {
            throw error;
          }
          throw new ExpoError('ERR_SQLITE_OPEN', 'Unable to import asset database: ' + String(error));
        } finally {
          await fs.close(file);
        }
        return null;
      });
    });
  }

  private requireArg(args: Object[], index: number, label: string): Object {
    if (args.length <= index) {
      throw new ExpoError('ERR_SQLITE_ARGUMENT', 'Missing required argument: ' + label);
    }
    return args[index];
  }

  private resolveSourceUri(input: Object): string {
    if (typeof input !== 'string' || input.length === 0) {
      throw new ExpoError('ERR_SQLITE_OPEN', 'Expected a valid asset database URI');
    }
    const uri = input as string;
    if (uri.includes('\u0000')) {
      throw new ExpoError('ERR_SQLITE_OPEN', 'Invalid asset database URI');
    }
    if (uri.startsWith('file://')) {
      try {
        const decoded = new fileUri.FileUri(uri).path;
        if (decoded.length === 0 || decoded.includes('\u0000')) {
          throw new ExpoError('ERR_SQLITE_OPEN', 'Invalid asset database URI');
        }
        return decoded;
      } catch (error) {
        if (error instanceof ExpoError) {
          throw error;
        }
        throw new ExpoError('ERR_SQLITE_OPEN', 'Invalid asset database URI');
      }
    }
    return uri;
  }

  private resolve(input: Object): string {
    if (typeof input !== 'string' || input.length === 0) {
      throw new ExpoError('ERR_SQLITE_PATH', 'Expected a valid database path');
    }
    const uri = input as string;
    if (uri === ':memory:') {
      return uri;
    }
    let path: string = uri;
    if (uri.startsWith('file://')) {
      try {
        path = new fileUri.FileUri(uri).path;
      } catch {
        throw new ExpoError('ERR_SQLITE_PATH', 'Invalid database file URI');
      }
    }
    const normalized = path.replace(new RegExp('/+', 'g'), '/').replace(new RegExp('/\\./', 'g'), '/');
    const ability = this.context.ability;
    const roots: string[] = [];
    if (ability.filesDir && ability.filesDir.length > 0) {
      roots.push(ability.filesDir + '/');
    }
    if (ability.cacheDir && ability.cacheDir.length > 0) {
      roots.push(ability.cacheDir + '/');
    }
    if (ability.tempDir && ability.tempDir.length > 0) {
      roots.push(ability.tempDir + '/');
    }
    if (ability.databaseDir && ability.databaseDir.length > 0) {
      roots.push(ability.databaseDir + '/');
    }
    let allowed = false;
    for (let i = 0; i < roots.length; i++) {
      if (normalized.startsWith(roots[i])) {
        allowed = true;
        break;
      }
    }
    if (
      !allowed ||
      normalized.split('/').includes('..') ||
      normalized.includes('\u0000')
    ) {
      throw new ExpoError('ERR_SQLITE_PATH', 'Expected a path in app storage');
    }
    return normalized;
  }

  private pathExists(path: string): boolean {
    try {
      return fs.accessSync(path);
    } catch {
      return false;
    }
  }

  private ensure(input: Object): null {
    const path = this.resolve(input);
    if (path !== ':memory:') {
      const slashIndex = path.lastIndexOf('/');
      if (slashIndex > 0) {
        const parent = path.substring(0, slashIndex);
        try {
          if (!fs.accessSync(parent)) {
            fs.mkdirSync(parent, true);
          } else if (!fs.statSync(parent).isDirectory()) {
            throw new ExpoError('ERR_SQLITE_PATH', 'Database parent path is not a directory: ' + parent);
          }
        } catch (error) {
          if (error instanceof ExpoError) {
            throw error;
          }
          throw new ExpoError('ERR_SQLITE_PATH', 'Unable to create database directory: ' + String(error));
        }
      }
    }
    return null;
  }

  private removeSidecars(path: string): void {
    const suffixes: string[] = ['-wal', '-shm', '-journal'];
    for (const suffix of suffixes) {
      const sidecar = path + suffix;
      try {
        if (fs.accessSync(sidecar)) {
          fs.unlinkSync(sidecar);
        }
      } catch (error) {
        throw new ExpoError('ERR_SQLITE_DELETE', 'Unable to remove database sidecar: ' + String(error));
      }
    }
  }

  private remove(input: Object): null {
    const path = this.resolve(input);
    if (path !== ':memory:') {
      if (!this.pathExists(path)) {
        throw new ExpoError('ERR_SQLITE_NOT_FOUND', "Database '" + path + "' not found");
      }
      const suffixes: string[] = ['', '-wal', '-shm', '-journal'];
      for (const suffix of suffixes) {
        const target = path + suffix;
        try {
          if (fs.accessSync(target)) {
            fs.unlinkSync(target);
          }
        } catch (error) {
          throw new ExpoError('ERR_SQLITE_DELETE', 'Unable to delete database file: ' + String(error));
        }
      }
    }
    return null;
  }
}
