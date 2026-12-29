import { ConfigurationConstant } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { fileIo as fs, fileUri, WatchEvent } from '@kit.CoreFileKit';
import { formBindingData, formProvider } from '@kit.FormKit';
import {
  Class,
  Constant,
  Constructor,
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
  OnStopObserving,
  SharedObject,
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

export class ExpoWidgetObject extends SharedObject {
  public readonly name: string;

  constructor(name: string) {
    super();
    this.__expo_module_name__ = 'ExpoWidgets';
    this.__expo_class_name__ = 'Widget';
    this.name = name;
  }
}

export class ExpoLiveActivityFactoryObject extends SharedObject {
  public readonly name: string;

  constructor(name: string) {
    super();
    this.__expo_module_name__ = 'ExpoWidgets';
    this.__expo_class_name__ = 'LiveActivityFactory';
    this.name = name;
  }
}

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
      Events(
        'onExpoWidgetQueueChanged',
        'onExpoWidgetsUserInteraction',
        'onExpoWidgetsPushToStartTokenReceived',
        'onExpoWidgetsTokenReceived'
      );

      Class('Widget', () => {
        Constructor((args: Object[]): Object => {
          const validName = this.validateName(args[0] as string);
          return new ExpoWidgetObject(validName);
        });

        Function('reload', (args: Object[]): null => {
          const self = args[0] as ExpoWidgetObject;
          this.reload(self.name);
          return null;
        });

        Function('storeTimeline', (args: Object[]): null => {
          const self = args[0] as ExpoWidgetObject;
          this.writeTimelineFile(self.name, args[1]);
          return null;
        });

        Function('readTimeline', (args: Object[]): string => {
          const self = args[0] as ExpoWidgetObject;
          return this.readTimelineFile(self.name);
        });
      });

      Class('LiveActivityFactory', () => {
        Constructor((args: Object[]): Object => {
          const name = args.length > 0 && typeof args[0] === 'string' ? (args[0] as string) : '';
          return new ExpoLiveActivityFactoryObject(name);
        });

        Function('start', (): Object => {
          throw new ExpoError(
            'ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED',
            'HarmonyOS does not support LiveActivity.start'
          );
        });

        Function('getInstances', (): Object[] => {
          const empty: Object[] = [];
          return empty;
        });
      });

      Function('storeTimeline', (args: Object[]): null => {
        this.writeTimelineFile(args[0] as string, args[1]);
        return null;
      });

      Function('readTimeline', (args: Object[]): string => {
        return this.readTimelineFile(args[0] as string);
      });

      Function('reloadAllWidgets', (): null => {
        this.reload('');
        return null;
      });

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

  private validateName(name: string): string {
    if (typeof name !== 'string' || !VALID_WIDGET_NAME.test(name) || name.includes('..')) {
      throw new ExpoError('ERR_WIDGET_NAME', 'Invalid widget name');
    }
    return name;
  }

  private writeTimelineFile(name: string, payload: Object): void {
    if (typeof payload !== 'string') {
      throw new ExpoError('ERR_WIDGET_TIMELINE', 'Expected serialized widget timeline string');
    }
    this.ensureDir();
    const targetPath = this.path(name);
    const tmpPath = targetPath + '.' + String(++this.writeSeq) + '.tmp';
    const file = fs.openSync(tmpPath, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
    try {
      fs.writeSync(file.fd, payload);
      fs.closeSync(file);
      fs.renameSync(tmpPath, targetPath);
    } catch (error) {
      try {
        fs.closeSync(file);
      } catch (_closeError) {
        // Ignore close failure after write error.
      }
      try {
        fs.unlinkSync(tmpPath);
      } catch (_unlinkError) {
        // Ignore cleanup failure.
      }
      throw error as Error;
    }
    this.reload(name);
  }

  private readTimelineFile(name: string): string {
    const targetPath = this.path(name);
    if (!fs.accessSync(targetPath)) {
      return '[]';
    }
    try {
      return fs.readTextSync(targetPath);
    } catch (_error) {
      return '[]';
    }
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
          const payload: Record<string, Object> = {};
          this.sendEvent('onExpoWidgetQueueChanged', payload);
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
    try {
      this.watcher?.stop();
    } catch (_error) {
      // Ignore watcher teardown error.
    }
    this.watcher = undefined;
  }

  private ensureDir(): void {
    if (!fs.accessSync(this.dir)) {
      fs.mkdirSync(this.dir, true);
    }
  }

  private path(name: string): string {
    return this.dir + '/timeline-' + this.validateName(name) + '.json';
  }

  private records(): RecordInfo[] {
    if (!fs.accessSync(this.dir)) {
      return [];
    }
    const list: RecordInfo[] = [];
    for (const fileName of fs.listFileSync(this.dir)) {
      if (fileName.startsWith('form-') && fileName.endsWith('.json')) {
        try {
          const parsed = JSON.parse(fs.readTextSync(this.dir + '/' + fileName)) as RecordInfo;
          if (parsed && typeof parsed.formId === 'string' && typeof parsed.widgetName === 'string') {
            list.push(parsed);
          }
        } catch (_error) {
          // Ignore malformed form record files.
        }
      }
    }
    return list;
  }

  private pruneFormRecord(formId: string): void {
    try {
      fs.unlinkSync(this.dir + '/form-' + formId + '.json');
    } catch (_error) {
      // Ignore already-removed stale record.
    }
  }

  private reload(name: string): void {
    if (!canIUse('SystemCapability.Ability.Form')) {
      return;
    }
    const now = Date.now();
    this.records().forEach((record: RecordInfo) => {
      try {
        if (name && record.widgetName !== name) {
          return;
        }
        const targetPath = this.path(record.widgetName);
        if (!fs.accessSync(targetPath)) {
          return;
        }
        let values: CardEntry[] = [];
        try {
          const parsed = JSON.parse(fs.readTextSync(targetPath)) as CardEntry[];
          values = Array.isArray(parsed) ? parsed : [];
        } catch (_error) {
          return;
        }
        const current = values.filter((value: CardEntry) => value.timestamp <= now).pop();
        const family = record.dimension === 2
          ? 'systemSmall'
          : (record.dimension === 4 || record.dimension === 7 ? 'systemLarge' : 'systemMedium');
        const scheme = this.context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK
          ? 'dark'
          : 'light';
        const empty: EmptyWidget = { title: record.widgetName, subtitle: '', buttons: [] };
        const data = formBindingData.createFormBindingData(
          current?.variants?.[family + '-' + scheme] ?? current?.display ?? empty
        );
        try {
          formProvider.updateForm(record.formId, data).catch((err: Object) => {
            const biz = err as BusinessError;
            if (biz.code === 16501001) {
              this.pruneFormRecord(record.formId);
            }
            console.warn(biz.message ?? String(err));
          });
        } catch (err) {
          const biz = err as BusinessError;
          if (biz.code === 16501001) {
            this.pruneFormRecord(record.formId);
          }
          console.warn(biz.message ?? String(err));
        }

        const nextEntry = values.find((value: CardEntry) => value.timestamp > now);
        if (nextEntry) {
          const minutes = Math.max(5, Math.ceil((nextEntry.timestamp - now) / 60000));
          try {
            formProvider
              .setFormNextRefreshTime(record.formId, minutes)
              .catch((err: Object) => {
                const biz = err as BusinessError;
                if (biz.code === 16501001) {
                  this.pruneFormRecord(record.formId);
                }
                console.warn(biz.message ?? String(err));
              });
          } catch (err) {
            console.warn((err as Error).message);
          }
        }
      } catch (err) {
        console.warn((err as Error).message);
      }
    });
  }
}
