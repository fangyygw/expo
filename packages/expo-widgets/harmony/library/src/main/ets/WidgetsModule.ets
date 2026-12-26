import { ConfigurationConstant } from '@kit.AbilityKit';
import { fileIo as fs, fileUri, WatchEvent } from '@kit.CoreFileKit';
import { formBindingData, formProvider } from '@kit.FormKit';
import {
  Constant,
  Events,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving
} from '@expo-rnoh/expo-modules-core';

interface EmptyWidget {
  title: string;
  subtitle: string;
  buttons: Object[];
}

interface WidgetTap {
  timestamp: number;
  source: string;
}

interface CardEntry {
  timestamp: number;
  display: Object;
  variants?: Record<string, Object>;
}

interface RecordInfo {
  formId: string;
  widgetName: string;
  dimension?: number;
}

const VALID_WIDGET_NAME = new RegExp('^[a-zA-Z0-9_.-]+$');
const EVENT_FILE_PATTERN = new RegExp('event-[^/]+\\.json$');

export class WidgetsModule extends Module {
  private dir: string;
  private watcher?: fs.Watcher;
  private writeSeq: number = 0;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.dir = context.ability.filesDir + '/expo-widgets';
    this.ensureDir();
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoWidgets');
      Constant('widgetsDirectory', (): string => fileUri.getUriFromPath(this.dir));
      Events('onExpoWidgetQueueChanged');

      Function('storeTimeline', (args: Object[]): null => {
        const name = args[0] as string;
        const payload = args[1];
        if (typeof payload !== 'string') {
          throw new ExpoError('ERR_WIDGET_TIMELINE', 'Expected serialized widget timeline string');
        }
        this.ensureDir();
        const targetPath = this.path(name);
        const tmpPath = targetPath + '.' + String(++this.writeSeq) + '.tmp';
        const file = fs.openSync(tmpPath, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
        try {
          fs.writeSync(file.fd, payload);
        } finally {
          fs.closeSync(file);
        }
        fs.renameSync(tmpPath, targetPath);
        this.reload(name);
        return null;
      });

      Function('readTimeline', (args: Object[]): string => {
        const targetPath = this.path(args[0] as string);
        if (!fs.accessSync(targetPath)) {
          return '[]';
        }
        try {
          return fs.readTextSync(targetPath);
        } catch (_error) {
          return '[]';
        }
      });

      Function('reloadAllWidgets', (): null => {
        this.reload('');
        return null;
      });

      Function('debugFormIdsCount', (): number => this.records().length);
      Function('debugFormRecords', (): string => JSON.stringify(this.records()));

      Function('takePendingInteractions', (args: Object[]): WidgetTap[] => {
        if (!fs.accessSync(this.dir)) {
          return [];
        }
        const active = args[0] as string[] | undefined;
        const events: WidgetTap[] = [];
        for (const fileName of fs.listFileSync(this.dir)) {
          if (!fileName.startsWith('event-') || !fileName.endsWith('.json')) {
            continue;
          }
          const filePath = this.dir + '/' + fileName;
          try {
            const event = JSON.parse(fs.readTextSync(filePath)) as WidgetTap;
            if (active && !active.includes(event.source)) {
              continue;
            }
            fs.unlinkSync(filePath);
            events.push(event);
          } catch (_error) {
            // Skip or clean up unreadable/corrupted event file without blocking others.
            try {
              fs.unlinkSync(filePath);
            } catch (_cleanupError) {
              // Ignore cleanup failure.
            }
          }
        }
        return events.sort((a: WidgetTap, b: WidgetTap) => a.timestamp - b.timestamp);
      });

      OnStartObserving('onExpoWidgetQueueChanged', () => {
        this.startQueueObserver();
      });

      OnStopObserving('onExpoWidgetQueueChanged', () => {
        this.stopQueueObserver();
      });

      OnDestroy(() => {
        this.stopQueueObserver();
      });
    });
  }

  private startQueueObserver(): void {
    if (this.watcher) {
      return;
    }
    // The FormExtension commits event files with an atomic rename (IN_MOVED_TO).
    this.ensureDir();
    try {
      this.watcher = fs.createWatcher(this.dir, 0x80, (change: WatchEvent) => {
        if (EVENT_FILE_PATTERN.test(change.fileName)) {
          this.sendEvent('onExpoWidgetQueueChanged', true);
        }
      });
      this.watcher.start();
    } catch (error) {
      this.watcher = undefined;
      // The app-state listener will also check this directory on resume.
      console.warn((error as Error).message);
    }
  }

  private stopQueueObserver(): void {
    this.watcher?.stop();
    this.watcher = undefined;
  }

  private ensureDir(): void {
    if (!fs.accessSync(this.dir)) {
      fs.mkdirSync(this.dir, true);
    }
  }

  private path(name: string): string {
    if (typeof name !== 'string' || !VALID_WIDGET_NAME.test(name) || name.includes('..')) {
      throw new ExpoError('ERR_WIDGET_NAME', 'Invalid widget name');
    }
    return this.dir + '/timeline-' + name + '.json';
  }

  private records(): RecordInfo[] {
    if (!fs.accessSync(this.dir)) {
      return [];
    }
    const list: RecordInfo[] = [];
    for (const fileName of fs.listFileSync(this.dir)) {
      if (fileName.startsWith('form-') && fileName.endsWith('.json')) {
        try {
          list.push(JSON.parse(fs.readTextSync(this.dir + '/' + fileName)) as RecordInfo);
        } catch (_error) {
          // Ignore malformed form record files.
        }
      }
    }
    return list;
  }

  private reload(name: string): void {
    const now = Date.now();
    this.records().forEach((record: RecordInfo) => {
      if (name && record.widgetName !== name) {
        return;
      }
      const targetPath = this.path(record.widgetName);
      if (!fs.accessSync(targetPath)) {
        return;
      }
      let values: CardEntry[] = [];
      try {
        values = JSON.parse(fs.readTextSync(targetPath)) as CardEntry[];
      } catch (_error) {
        return;
      }
      const current = values.filter((value: CardEntry) => value.timestamp <= now).pop();
      const family = record.dimension === 2 ? 'systemSmall' : record.dimension === 4 ? 'systemLarge' : 'systemMedium';
      const scheme = this.context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK
        ? 'dark'
        : 'light';
      const empty: EmptyWidget = { title: record.widgetName, subtitle: '', buttons: [] };
      const data = formBindingData.createFormBindingData(
        current?.variants?.[family + '-' + scheme] ?? current?.display ?? empty
      );
      try {
        formProvider.updateForm(record.formId, data).catch((err: Error) => console.warn(err.message));
      } catch (err) {
        console.warn((err as Error).message);
      }

      const nextEntry = values.find((value: CardEntry) => value.timestamp > now);
      if (nextEntry) {
        const minutes = Math.max(5, Math.ceil((nextEntry.timestamp - now) / 60000));
        try {
          formProvider
            .setFormNextRefreshTime(record.formId, minutes)
            .catch((err: Error) => console.warn(err.message));
        } catch (err) {
          console.warn((err as Error).message);
        }
      }
    });
  }
}
