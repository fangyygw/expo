import { fileIo as fs, WatchEvent } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';

export interface PendingWork {
  eventId: string;
  workId: number;
  name: string;
}

export interface BackgroundRuntime {
  wake(): void;
  expire(workId: number): void;
}

// WorkScheduler and UI ability contexts can have separate native lifetimes. Persist
// delivery before signalling a hot JS runtime. The executor's acknowledgement is
// the only successful delivery path that removes the event from the queue.
export class AppLoader {
  private static runtimes: Map<string, BackgroundRuntime> = new Map();
  private dir: string;
  private unsubscribe?: () => void;

  constructor(filesDir: string) {
    this.dir = filesDir + '/expo-pending-work';
    if (!fs.accessSync(this.dir)) fs.mkdirSync(this.dir, true);
  }

  public attach(runtime: BackgroundRuntime): void {
    this.unsubscribe?.();
    AppLoader.runtimes.set(this.dir, runtime);
    // The extension can run on another ArkTS VM. Atomic renames let the file
    // watcher signal the app without publishing task parameters to other apps.
    const watcher = fs.createWatcher(this.dir, 0x80, (event: WatchEvent) => {
      if (event.fileName.endsWith('.json') && AppLoader.runtimes.get(this.dir) === runtime) runtime.wake();
    });
    watcher.start();
    this.unsubscribe = (): void => watcher.stop();
    runtime.wake();
  }

  public detach(runtime: BackgroundRuntime): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    if (AppLoader.runtimes.get(this.dir) === runtime) AppLoader.runtimes.delete(this.dir);
  }

  public enqueue(workId: number, name: string): void {
    // Periodic work is coalesced while no JS task runner is available.
    const pending = this.pending().find((event: PendingWork) => event.workId === workId && event.name === name);
    if (!pending) {
      const event: PendingWork = { workId: workId, name: name, eventId: util.generateRandomUUID(true) };
      const path = this.dir + '/' + event.eventId;
      const file = fs.openSync(path + '.tmp', fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
      try {
        fs.writeSync(file.fd, JSON.stringify(event));
        fs.fsyncSync(file.fd);
      } finally {
        fs.closeSync(file);
      }
      fs.renameSync(path + '.tmp', path + '.json');
    }
    AppLoader.runtimes.get(this.dir)?.wake();
  }

  public stop(workId: number): void {
    AppLoader.runtimes.get(this.dir)?.expire(workId);
  }

  public pending(): PendingWork[] {
    const queue: PendingWork[] = [];
    for (const name of fs.listFileSync(this.dir)) {
      if (!/^[\da-f-]{36}\.json$/i.test(name)) continue;
      try {
        const item = JSON.parse(fs.readTextSync(this.dir + '/' + name)) as PendingWork;
        if (item.eventId + '.json' === name) queue.push(item);
      } catch (err) {
        // Another runtime can consume a record between list and read.
        if (fs.accessSync(this.dir + '/' + name)) throw err as Error;
      }
    }
    return queue;
  }

  public acknowledge(eventId: string): void {
    if (!/^[\da-f-]{36}$/i.test(eventId)) return;
    const file = this.dir + '/' + eventId + '.json';
    if (fs.accessSync(file)) fs.unlinkSync(file);
  }
}
