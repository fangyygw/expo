import { ConfigurationConstant } from '@kit.AbilityKit';
import { Want } from '@kit.AbilityKit';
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

export default class ExpoFormExtension extends FormExtensionAbility {
  private directory(): string {
    const dir = this.context.filesDir + '/expo-widgets/';
    if (!fs.accessSync(dir)) fs.mkdirSync(dir, true);
    return dir;
  }

  private write(name: string, data: Object): void {
    const path = this.directory() + name;
    const temp = path + '.' + util.generateRandomUUID(true);
    const file = fs.openSync(temp, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
    try {
      fs.writeSync(file.fd, JSON.stringify(data));
    } finally {
      fs.closeSync(file);
    }
    fs.renameSync(temp, path);
  }

  private find(id: string): WidgetRecord | undefined {
    if (!/^\d+$/.test(id)) return undefined;
    const path = this.directory() + 'form-' + id + '.json';
    return fs.accessSync(path) ? JSON.parse(fs.readTextSync(path)) as WidgetRecord : undefined;
  }

  private display(name: string, dimension: number): WidgetDisplay {
    const path = this.directory() + 'timeline-' + name + '.json';
    if (fs.accessSync(path)) {
      const entries = JSON.parse(fs.readTextSync(path)) as TimelineEntry[];
      const entry = entries.filter((item: TimelineEntry) => item.timestamp <= Date.now()).pop();
      const family = dimension === 2 ? 'systemSmall' : dimension === 4 ? 'systemLarge' : 'systemMedium';
      const scheme = this.context.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK ? 'dark' : 'light';
      if (entry) return entry.variants?.[family + '-' + scheme] ?? entry.display;
    }
    return { title: name, subtitle: '', buttons: [] };
  }

  public override onAddForm(want: Want): formBindingData.FormBindingData {
    const id = String(want.parameters?.[formInfo.FormParam.IDENTITY_KEY] ?? '');
    const name = String(want.parameters?.[formInfo.FormParam.NAME_KEY] ?? '');
    if (!/^[A-Za-z0-9_.-]+$/.test(name)) return formBindingData.createFormBindingData({});
    if (/^\d+$/.test(id)) {
      const record: WidgetRecord = {
        formId: id, widgetName: name, dimension: Number(want.parameters?.[formInfo.FormParam.DIMENSION_KEY] ?? 0)
      };
      this.write('form-' + id + '.json', record);
    }
    return formBindingData.createFormBindingData(this.display(name, Number(want.parameters?.[formInfo.FormParam.DIMENSION_KEY] ?? 0)));
  }

  public override onUpdateForm(id: string): void {
    const record = this.find(id);
    if (!record) return;
    const data = formBindingData.createFormBindingData(this.display(record.widgetName, record.dimension));
    formProvider.updateForm(id, data).catch((error: Error) => console.warn(error.message));
  }

  public override onFormEvent(id: string, message: string): void {
    const record = this.find(id);
    if (!record) return;
    let payload: Record<string, string>;
    try { payload = JSON.parse(message) as Record<string, string>; } catch (error) { return; }
    if (!payload) return;
    const target = payload['target'];
    if (!this.display(record.widgetName, record.dimension).buttons.some((button: ButtonInfo) => button.target === target)) return;
    const event: Interaction = {
      source: record.widgetName, type: 'ExpoWidgetsUserInteraction', target: target, timestamp: Date.now()
    };
    this.write('event-' + util.generateRandomUUID(true) + '.json', event);
  }

  public override onRemoveForm(id: string): void {
    if (this.find(id)) fs.unlinkSync(this.directory() + 'form-' + id + '.json');
  }
}
