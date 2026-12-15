import { ConfigurationConstant } from '@kit.AbilityKit';
import { fileIo as fs, fileUri, WatchEvent } from '@kit.CoreFileKit';
import { formBindingData, formProvider } from '@kit.FormKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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

export class WidgetsModule extends ExpoModule {
  public name: string = 'ExpoWidgets';
  private dir: string;
  private watcher?: fs.Watcher;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.dir = context.ability.filesDir + '/expo-widgets';
    if (!fs.accessSync(this.dir)) fs.mkdirSync(this.dir, true);
    this.constants['widgetsDirectory'] = fileUri.getUriFromPath(this.dir);
    this.syncMethods.set('storeTimeline', (args: Object[]) => {
      const name = args[0] as string;
      const path = this.path(name);
      const file = fs.openSync(path + '.tmp', fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
      try {
        fs.writeSync(file.fd, args[1] as string);
      } finally {
        fs.closeSync(file);
      }
      fs.renameSync(path + '.tmp', path);
      this.reload(name);
      return null;
    });
    this.syncMethods.set('readTimeline', (args: Object[]) => {
      const path = this.path(args[0] as string);
      return fs.accessSync(path) ? fs.readTextSync(path) : '[]';
    });
    this.syncMethods.set('reloadAllWidgets', () => {
      this.reload('');
      return null;
    });
    this.syncMethods.set('debugFormIdsCount', () => this.records().length);
    this.syncMethods.set('debugFormRecords', () => JSON.stringify(this.records()));
    this.syncMethods.set('takePendingInteractions', (args: Object[]) => {
      const active = args[0] as string[] | undefined;
      const events: WidgetTap[] = [];
      for (const path of fs.listFileSync(this.dir)) {
        if (!path.startsWith('event-') || !path.endsWith('.json')) continue;
        const file = this.dir + '/' + path;
        const event = JSON.parse(fs.readTextSync(file)) as WidgetTap;
        if (active && !active.includes(event.source)) continue;
        fs.unlinkSync(file);
        events.push(event);
      }
      return events.sort((a: WidgetTap, b: WidgetTap) => a.timestamp - b.timestamp);
    });
  }

  public override observe(event: string, active: boolean): void {
    if (event !== 'onExpoWidgetQueueChanged') return;
    if (!active) {
      this.watcher?.stop();
      this.watcher = undefined;
    } else if (!this.watcher) {
      // The FormExtension commits event files with an atomic rename (IN_MOVED_TO).
      try {
        this.watcher = fs.createWatcher(this.dir, 0x80, (change: WatchEvent) => {
          if (/event-[^/]+\.json$/.test(change.fileName)) this.sendEvent(event, true);
        });
        this.watcher.start();
      } catch (error) {
        this.watcher = undefined;
        // The app-state listener will also check this directory on resume.
        console.warn((error as Error).message);
      }
    }
  }

  public override destroy(): void {
    this.observe('onExpoWidgetQueueChanged', false);
  }

  private path(name: string): string {
    if (!/^[a-zA-Z0-9_.-]+$/.test(name)) throw new ExpoError('ERR_WIDGET_NAME', 'Invalid widget name');
    return this.dir + '/timeline-' + name + '.json';
  }

  private records(): RecordInfo[] {
    const list: RecordInfo[] = [];
    for (const path of fs.listFileSync(this.dir)) {
      if (path.startsWith('form-') && path.endsWith('.json')) {
        list.push(JSON.parse(fs.readTextSync(this.dir + '/' + path)) as RecordInfo);
      }
    }
    return list;
  }

  private reload(name: string): void {
    this.records().forEach((record: RecordInfo) => {
      if (name && record.widgetName !== name) return;
      const path = this.path(record.widgetName);
      if (!fs.accessSync(path)) return;
      const values = JSON.parse(fs.readTextSync(path)) as CardEntry[];
      const current = values.filter((value: CardEntry) => value.timestamp <= Date.now()).pop();
      const family = record.dimension === 2 ? 'systemSmall' : record.dimension === 4 ? 'systemLarge' : 'systemMedium';
      const scheme = this.context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK ? 'dark' : 'light';
      const empty: EmptyWidget = { title: record.widgetName, subtitle: '', buttons: [] };
      const data = formBindingData.createFormBindingData(current?.variants?.[family + '-' + scheme] ?? current?.display ?? empty);
      formProvider.updateForm(record.formId, data).catch((err: Error) => console.warn(err.message));
    });
  }
}
