import { hidebug } from '@kit.PerformanceAnalysisKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Class,
  Constant,
  Constructor,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnCreate,
  Property,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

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

class DebugSessionRecord {
  public id: string;
  public type: string;
  public startDate: string;
  public endDate: string | null;
  public metrics: Object[];
  public logs: LogRecordItem[];
  public crashReport: Object | null = null;

  constructor(
    id: string,
    type: string,
    startDate: string,
    endDate: string | null,
    metrics: Object[],
    logs: LogRecordItem[]
  ) {
    this.id = id;
    this.type = type;
    this.startDate = startDate;
    this.endDate = endDate;
    this.metrics = metrics;
    this.logs = logs;
  }
}

export class ExpoAppMetricsSession extends SharedObject {
  public readonly id: string;
  public readonly type: string;
  public readonly startDate: string;
  public endDate: string | null = null;

  constructor(id: string, type: string, startDate: string) {
    super();
    this.__expo_module_name__ = 'ExpoAppMetrics';
    this.__expo_class_name__ = 'Session';
    this.id = id;
    this.type = type;
    this.startDate = startDate;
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

function readMetricSessionId(row: Object): string | undefined {
  if (row instanceof MetricRecord) {
    return row.sessionId;
  }
  if (typeof row === 'object' && row !== null) {
    const entries = Object.entries(row as Record<string, Object>);
    for (let i = 0; i < entries.length; i++) {
      if (entries[i][0] === 'sessionId' && typeof entries[i][1] === 'string') {
        return entries[i][1] as string;
      }
    }
  }
  return undefined;
}

export class AppMetricsModule extends Module {
  private metrics: Object[] = [];
  private logs: LogRecordItem[] = [];
  private errors: Object[] = [];
  private id: string = util.generateRandomUUID(true);
  private started: number = Date.now();
  private marked: Set<string> = new Set();
  private globalAttributes: Record<string, Object> = {};
  private mainSession: ExpoAppMetricsSession | null = null;
  private foregroundSession: ExpoAppMetricsSession | null = null;
  private inactiveSessions: ExpoAppMetricsSession[] = [];
  private sessionSequence: number = 0;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAppMetrics');
      Constant('sessionId', (): string => {
        return this.id;
      });
      Constant('startDate', (): string => {
        return new Date(this.started).toISOString();
      });

      OnCreate(() => {
        this.ensureMainSession();
        if (this.foregroundSession === null) {
          this.sessionSequence += 1;
          this.foregroundSession = new ExpoAppMetricsSession(
            this.id + '-' + String(this.sessionSequence),
            'foreground',
            new Date().toISOString()
          );
        }
      });

      OnAppEntersForeground(() => {
        if (this.foregroundSession === null) {
          this.sessionSequence += 1;
          this.foregroundSession = new ExpoAppMetricsSession(
            this.id + '-' + String(this.sessionSequence),
            'foreground',
            new Date().toISOString()
          );
        }
      });

      OnAppEntersBackground(() => {
        if (this.foregroundSession !== null) {
          this.foregroundSession.endDate = new Date().toISOString();
          this.inactiveSessions.push(this.foregroundSession);
          this.foregroundSession = null;
          if (this.inactiveSessions.length > 30) {
            this.inactiveSessions.shift();
          }
        }
      });

      Class('Session', () => {
        Constructor((): Object => {
          throw new ExpoError(
            'ERR_APP_METRICS_SESSION',
            'Session objects are managed natively. Obtain one from AppMetrics.getMainSession() or AppMetrics.getForegroundSession().'
          );
        });

        Property('id', (args: Object[]): string => {
          return (args[0] as ExpoAppMetricsSession).id;
        });
        Property('type', (args: Object[]): string => {
          return (args[0] as ExpoAppMetricsSession).type;
        });
        Property('startDate', (args: Object[]): string => {
          return (args[0] as ExpoAppMetricsSession).startDate;
        });

        AsyncFunction('isActive', async (args: Object[]): Promise<boolean> => {
          return (args[0] as ExpoAppMetricsSession).endDate === null;
        });
        AsyncFunction('getEndDate', async (args: Object[]): Promise<string | null> => {
          return (args[0] as ExpoAppMetricsSession).endDate;
        });
        AsyncFunction('getMetrics', async (args: Object[]): Promise<Object[]> => {
          return this.getMetricsForSession((args[0] as ExpoAppMetricsSession).id);
        });
        AsyncFunction('getLogs', async (args: Object[]): Promise<LogRecordItem[]> => {
          return this.getLogsForSession(args[0] as ExpoAppMetricsSession);
        });
        AsyncFunction('addMetric', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoAppMetricsSession;
          const raw = args.length > 1 ? args[1] : undefined;
          this.appendMetricForSession(self.id, raw);
          return null;
        });
      });

      Function('getMainSession', (): ExpoAppMetricsSession => {
        return this.ensureMainSession();
      });
      AsyncFunction('getForegroundSession', async (): Promise<ExpoAppMetricsSession | null> => {
        return this.foregroundSession;
      });
      AsyncFunction('getInactiveSessions', async (): Promise<DebugSessionRecord[]> => {
        const result: DebugSessionRecord[] = [];
        for (let i = this.inactiveSessions.length - 1; i >= 0; i--) {
          const session = this.inactiveSessions[i];
          result.push(
            new DebugSessionRecord(
              session.id,
              session.type,
              session.startDate,
              session.endDate,
              this.getMetricsForSession(session.id),
              this.getLogsForSession(session)
            )
          );
        }
        return result;
      });

      Function('markFirstRender', (): null => {
        return this.mark('timeToFirstRender', 'appStartup', undefined);
      });
      Function('markInteractive', (args: Object[]): null => {
        return this.mark('timeToInteractive', 'appStartup', args.length > 0 ? args[0] : undefined);
      });
      Function('setGlobalAttributes', (args: Object[]): null => {
        const next = args.length > 0 ? args[0] : undefined;
        this.globalAttributes = copyRecord(next);
        return null;
      });
      Function('logEvent', (args: Object[]): null => {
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
      Function('reportError', (args: Object[]): null => {
        if (args.length > 0 && args[0] !== undefined && args[0] !== null) {
          this.errors.push(args[0]);
          if (this.errors.length > 50) {
            this.errors.shift();
          }
        }
        return null;
      });
      AsyncFunction('takeMemoryUsageSnapshotAsync', async (): Promise<number> => {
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
      AsyncFunction('addCustomMetricToSession', async (args: Object[]): Promise<null> => {
        if (args.length > 0 && args[0] !== undefined && args[0] !== null) {
          this.pushMetric(args[0]);
        }
        return null;
      });
      AsyncFunction('getMetrics', async (): Promise<Object[]> => {
        return this.metrics;
      });
      AsyncFunction('getLogs', async (): Promise<LogRecordItem[]> => {
        return this.logs;
      });
      AsyncFunction('getAllCrashReports', async (): Promise<Object[]> => {
        return this.errors;
      });
      AsyncFunction('clearStoredEntries', async (): Promise<null> => {
        this.errors = [];
        this.logs = [];
        this.metrics = [];
        this.marked.clear();
        return null;
      });
    });
  }

  private ensureMainSession(): ExpoAppMetricsSession {
    if (this.mainSession === null) {
      this.mainSession = new ExpoAppMetricsSession(
        this.id,
        'main',
        new Date(this.started).toISOString()
      );
    }
    return this.mainSession;
  }

  private getMetricsForSession(sessionId: string): Object[] {
    const filtered: Object[] = [];
    for (let i = 0; i < this.metrics.length; i++) {
      const row = this.metrics[i];
      if (readMetricSessionId(row) === sessionId) {
        filtered.push(row);
      }
    }
    return filtered;
  }

  private getLogsForSession(session: ExpoAppMetricsSession): LogRecordItem[] {
    const filtered: LogRecordItem[] = [];
    for (let i = 0; i < this.logs.length; i++) {
      const row = this.logs[i];
      if (row.timestamp >= session.startDate && (session.endDate === null || row.timestamp <= session.endDate)) {
        filtered.push(row);
      }
    }
    return filtered;
  }

  private pushMetric(metric: Object): void {
    this.metrics.push(metric);
    if (this.metrics.length > 500) {
      this.metrics.shift();
    }
  }

  private appendMetricForSession(sessionId: string, raw: Object | undefined): void {
    if (raw === undefined || raw === null || typeof raw !== 'object') {
      return;
    }
    const copy = copyRecord(raw);
    copy.sessionId = sessionId;
    this.pushMetric(copy);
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
      this.pushMetric(record);
    }
    return null;
  }
}
