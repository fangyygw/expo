import { hidebug } from '@kit.PerformanceAnalysisKit';
import { util } from '@kit.ArkTS';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class MetricRecord {
  public timestamp: string = new Date().toISOString();
  public category: string;
  public name: string;
  public sessionId: string;
  public value: number;
  public routeName: string | null = null;
  public params: Record<string, Object> | undefined = undefined;

  constructor(id: string, category: string, name: string, value: number) {
    this.sessionId = id;
    this.category = category;
    this.name = name;
    this.value = value;
  }
}

class LogRecordItem {
  public timestamp: string = new Date().toISOString();
  public name: string;
  public body: string | null = null;
  public severity: string = 'info';
  public attributes: Record<string, Object> = {};

  constructor(name: string) {
    this.name = name;
  }
}

function copyRecord(source: Object | null | undefined): Record<string, Object> {
  const result: Record<string, Object> = {};
  if (source === null || source === undefined || typeof source !== 'object') {
    return result;
  }
  const entries = Object.entries(source as Record<string, Object>);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const key = entry[0];
    const val = entry[1];
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

export class AppMetricsModule extends ExpoModule {
  public name: string = 'ExpoAppMetrics';
  private metrics: Object[] = [];
  private logs: LogRecordItem[] = [];
  private errors: Object[] = [];
  private id: string = util.generateRandomUUID(true);
  private started: number = Date.now();
  private marked: Set<string> = new Set();
  private globalAttributes: Record<string, Object> = {};

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['sessionId'] = this.id;
    this.constants['startDate'] = new Date(this.started).toISOString();

    this.syncMethods.set('markFirstRender', () => this.mark('firstRender', 'loadTime', undefined));
    this.syncMethods.set('markInteractive', (args: Object[]) =>
      this.mark('interactive', 'loadTime', args.length > 0 ? args[0] : undefined)
    );
    this.syncMethods.set('setGlobalAttributes', (args: Object[]) => {
      const next = args.length > 0 ? args[0] : undefined;
      this.globalAttributes = copyRecord(next);
      return null;
    });
    this.syncMethods.set('logEvent', (args: Object[]) => {
      const name = args.length > 0 ? String(args[0]) : '';
      const record = new LogRecordItem(name);
      const merged = copyRecord(this.globalAttributes);
      const options = args.length > 1 ? args[1] : undefined;
      if (options !== null && options !== undefined && typeof options === 'object') {
        const entries = Object.entries(options as Record<string, Object>);
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const key = entry[0];
          const val = entry[1];
          if (key === 'body' && typeof val === 'string') {
            record.body = val;
          } else if (key === 'severity' && typeof val === 'string') {
            record.severity = val;
          } else if (key === 'attributes' && val !== null && val !== undefined && typeof val === 'object') {
            const attrEntries = Object.entries(val as Record<string, Object>);
            for (let j = 0; j < attrEntries.length; j++) {
              const attrEntry = attrEntries[j];
              if (attrEntry[1] !== undefined) {
                merged[attrEntry[0]] = attrEntry[1];
              }
            }
          }
        }
      }
      record.attributes = merged;
      this.logs.push(record);
      if (this.logs.length > 500) {
        this.logs.shift();
      }
      return null;
    });
    this.syncMethods.set('reportError', (args: Object[]) => {
      if (args.length > 0 && args[0] !== undefined && args[0] !== null) {
        this.errors.push(args[0]);
        if (this.errors.length > 50) {
          this.errors.shift();
        }
      }
      return null;
    });
    this.methods.set('takeMemoryUsageSnapshotAsync', async (): Promise<number> => {
      let value = 0;
      try {
        value = Number(hidebug.getPss()) * 1024;
      } catch {
        value = 0;
      }
      this.metrics.push(new MetricRecord(this.id, 'memory', 'memoryUsage', value));
      if (this.metrics.length > 500) {
        this.metrics.shift();
      }
      return value;
    });
    this.methods.set('addCustomMetricToSession', async (args: Object[]): Promise<null> => {
      if (args.length > 0 && args[0] !== undefined && args[0] !== null) {
        this.metrics.push(args[0]);
        if (this.metrics.length > 500) {
          this.metrics.shift();
        }
      }
      return null;
    });
    this.methods.set('getMetrics', async (): Promise<Object[]> => this.metrics);
    this.methods.set('getLogs', async (): Promise<LogRecordItem[]> => this.logs);
    this.methods.set('getAllCrashReports', async (): Promise<Object[]> => this.errors);
    this.methods.set('clearStoredEntries', async (): Promise<null> => {
      this.errors = [];
      this.logs = [];
      this.metrics = [];
      this.marked.clear();
      return null;
    });
  }

  private mark(name: string, category: string, attrs: Object | undefined): null {
    if (!this.marked.has(name)) {
      this.marked.add(name);
      const record = new MetricRecord(this.id, category, name, Date.now() - this.started);
      if (attrs !== undefined && attrs !== null && typeof attrs === 'object') {
        const entries = Object.entries(attrs as Record<string, Object>);
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const key = entry[0];
          const val = entry[1];
          if (key === 'routeName' && typeof val === 'string') {
            record.routeName = val;
          } else if (key === 'params' && val !== null && val !== undefined && typeof val === 'object') {
            record.params = copyRecord(val);
          }
        }
      }
      this.metrics.push(record);
      if (this.metrics.length > 500) {
        this.metrics.shift();
      }
    }
    return null;
  }
}
