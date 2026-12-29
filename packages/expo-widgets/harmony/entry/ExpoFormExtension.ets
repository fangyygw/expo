import { Configuration, ConfigurationConstant, Want } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { fileIo as fs } from '@kit.CoreFileKit';
import { formBindingData, FormExtensionAbility, formInfo, formProvider } from '@kit.FormKit';

interface WidgetRecord {
  formId: string;
  widgetName: string;
  dimension: number;
}

interface ButtonInfo {
  label: string;
  target: string;
}

interface WidgetDisplay {
  title: string;
  subtitle: string;
  buttons: ButtonInfo[];
}

interface TimelineEntry {
  timestamp: number;
  display: WidgetDisplay;
  variants?: Record<string, WidgetDisplay>;
}

interface Interaction {
  type: string;
  source: string;
  target: string;
  timestamp: number;
}

const VALID_ID = new RegExp('^\\d+$');
const VALID_NAME = new RegExp('^[A-Za-z0-9_.-]+$');

export default class ExpoFormExtension extends FormExtensionAbility {
  private pendingForms: Map<string, WidgetRecord> = new Map();

  private directory(): string {
    const dir = this.context.filesDir + '/expo-widgets/';
    if (!fs.accessSync(dir)) {
      fs.mkdirSync(dir, true);
    }
    return dir;
  }

  private write(name: string, data: Object): void {
    const path = this.directory() + name;
    const temp = path + '.' + util.generateRandomUUID(true);
    const file = fs.openSync(temp, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
    try {
      fs.writeSync(file.fd, JSON.stringify(data));
      fs.closeSync(file);
      fs.renameSync(temp, path);
    } catch (error) {
      try {
        fs.closeSync(file);
      } catch (_closeError) {
        // Ignore close error after write failure.
      }
      try {
        fs.unlinkSync(temp);
      } catch (_unlinkError) {
        // Ignore unlink error during rollback.
      }
      throw error as Error;
    }
  }

  private find(id: string): WidgetRecord | undefined {
    if (!VALID_ID.test(id)) {
      return undefined;
    }
    const path = this.directory() + 'form-' + id + '.json';
    if (!fs.accessSync(path)) {
      return undefined;
    }
    try {
      return JSON.parse(fs.readTextSync(path)) as WidgetRecord;
    } catch (_error) {
      return undefined;
    }
  }

  private readEntries(name: string): TimelineEntry[] {
    const path = this.directory() + 'timeline-' + name + '.json';
    if (!fs.accessSync(path)) {
      return [];
    }
    try {
      return JSON.parse(fs.readTextSync(path)) as TimelineEntry[];
    } catch (_error) {
      return [];
    }
  }

  private listRecords(): WidgetRecord[] {
    const dir = this.directory();
    if (!fs.accessSync(dir)) {
      return [];
    }
    const list: WidgetRecord[] = [];
    for (const fileName of fs.listFileSync(dir)) {
      if (fileName.startsWith('form-') && fileName.endsWith('.json')) {
        try {
          const parsed = JSON.parse(fs.readTextSync(dir + fileName)) as WidgetRecord;
          if (parsed && typeof parsed.formId === 'string' && typeof parsed.widgetName === 'string') {
            list.push(parsed);
          }
        } catch (_error) {
          // Ignore malformed form record.
        }
      }
    }
    return list;
  }

  private display(name: string, dimension: number, colorMode?: ConfigurationConstant.ColorMode): WidgetDisplay {
    const entries = this.readEntries(name);
    const entry = entries.filter((item: TimelineEntry) => item.timestamp <= Date.now()).pop();
    const family = dimension === 2
      ? 'systemSmall'
      : (dimension === 4 || dimension === 7 ? 'systemLarge' : 'systemMedium');
    const mode = colorMode ?? this.context.config.colorMode;
    const scheme = mode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK ? 'dark' : 'light';
    if (entry) {
      return entry.variants?.[family + '-' + scheme] ?? entry.display;
    }
    return { title: name, subtitle: '', buttons: [] };
  }

  private scheduleNextRefresh(id: string, name: string): void {
    const now = Date.now();
    const nextEntry = this.readEntries(name).find((item: TimelineEntry) => item.timestamp > now);
    if (!nextEntry) {
      return;
    }
    const minutes = Math.max(5, Math.ceil((nextEntry.timestamp - now) / 60000));
    try {
      formProvider
        .setFormNextRefreshTime(id, minutes)
        .catch((error: Error) => console.warn(error.message));
    } catch (error) {
      console.warn((error as Error).message);
    }
  }

  public override onAddForm(want: Want): formBindingData.FormBindingData {
    const id = String(want.parameters?.[formInfo.FormParam.IDENTITY_KEY] ?? '');
    const name = String(want.parameters?.[formInfo.FormParam.NAME_KEY] ?? '');
    if (!VALID_NAME.test(name) || name.includes('..')) {
      return formBindingData.createFormBindingData({});
    }
    const dimension = Number(want.parameters?.[formInfo.FormParam.DIMENSION_KEY] ?? 0);
    const isTemporary = Boolean(want.parameters?.[formInfo.FormParam.TEMPORARY_KEY]);
    if (VALID_ID.test(id)) {
      const record: WidgetRecord = {
        formId: id,
        widgetName: name,
        dimension: dimension,
      };
      if (isTemporary) {
        this.pendingForms.set(id, record);
      } else {
        this.write('form-' + id + '.json', record);
        this.scheduleNextRefresh(id, name);
      }
    }
    return formBindingData.createFormBindingData(this.display(name, dimension));
  }

  public override onCastToNormalForm(id: string): void {
    const record = this.pendingForms.get(id);
    if (!record) {
      return;
    }
    this.pendingForms.delete(id);
    this.write('form-' + id + '.json', record);
    this.scheduleNextRefresh(id, record.widgetName);
  }

  public override onConfigurationUpdate(newConfig: Configuration): void {
    const records = this.listRecords();
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const data = formBindingData.createFormBindingData(
        this.display(record.widgetName, record.dimension, newConfig.colorMode)
      );
      try {
        formProvider.updateForm(record.formId, data).catch((error: Error) => console.warn(error.message));
      } catch (error) {
        console.warn((error as Error).message);
      }
    }
  }

  public override onUpdateForm(id: string): void {
    const record = this.find(id);
    if (!record) {
      return;
    }
    const data = formBindingData.createFormBindingData(this.display(record.widgetName, record.dimension));
    try {
      formProvider.updateForm(id, data).catch((error: Error) => console.warn(error.message));
    } catch (error) {
      console.warn((error as Error).message);
    }
    this.scheduleNextRefresh(id, record.widgetName);
  }

  public override onFormEvent(id: string, message: string): void {
    const record = this.find(id);
    if (!record) {
      return;
    }
    let payload: Record<string, string>;
    try {
      payload = JSON.parse(message) as Record<string, string>;
    } catch (_error) {
      return;
    }
    if (!payload) {
      return;
    }
    const target = payload['target'];
    if (!this.display(record.widgetName, record.dimension).buttons.some((button: ButtonInfo) => button.target === target)) {
      return;
    }
    const event: Interaction = {
      source: record.widgetName,
      type: 'ExpoWidgetsUserInteraction',
      target: target,
      timestamp: Date.now(),
    };
    this.write('event-' + util.generateRandomUUID(true) + '.json', event);
  }

  public override onRemoveForm(id: string): void {
    this.pendingForms.delete(id);
    if (this.find(id)) {
      try {
        fs.unlinkSync(this.directory() + 'form-' + id + '.json');
      } catch (_error) {
        // Ignore already-removed record file.
      }
    }
  }
}
