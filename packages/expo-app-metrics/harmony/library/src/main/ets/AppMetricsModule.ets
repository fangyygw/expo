import { hidebug } from '@kit.PerformanceAnalysisKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Class,
  Constructor,
  Events,
  ExpoError,
  ExpoNetworkRequestCompleted,
  ExpoNetworkRequestStarted,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnCreate,
  OnDestroy,
  Property,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';
import {
  ExpoNetworkRequestMonitor,
  ExpoNetworkRequestObserver,
} from './AppMetricsNetwork';
import {
  AppMetricsStore,
  CrashReportRecord,
  MetricRecord,
  PendingErrorRecord,
  PersistedSessionRecord,
} from './AppMetricsStore';
import {
  buildExceptionLogRecord,
  LogRecordItem,
  mergeAttributes,
  sanitizeAttributeValue,
  sanitizeLogEventAttributes,
  validateDisplayName,
  validateEventBody,
  validateEventName,
  validateSeverity,
  withDisplayNameAttribute,
} from './AppMetricsValidation';

class MemoryUsageSnapshotRecord {
  public physical: number;
  public available: number;
  public allocated: number;

  constructor(physical: number, available: number, allocated: number) {
    this.physical = physical;
    this.available = available;
    this.allocated = allocated;
  }
}

class DebugSessionRecord {
  public id: string;
  public type: string;
  public startDate: string;
  public endDate: string | null;
  public metrics: MetricRecord[];
  public logs: LogRecordItem[];
  public crashReport: CrashReportRecord | null;

  constructor(
    id: string,
    type: string,
    startDate: string,
    endDate: string | null,
    metrics: MetricRecord[],
    logs: LogRecordItem[],
    crashReport: CrashReportRecord | null
  ) {
    this.id = id;
    this.type = type;
    this.startDate = startDate;
    this.endDate = endDate;
    this.metrics = metrics;
    this.logs = logs;
    this.crashReport = crashReport;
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

function readOptionalString(record: Record<string, Object>, key: string): string | null {
  const val = record[key];
  return typeof val === 'string' ? (val as string) : null;
}

function readOptionalNumber(record: Record<string, Object>, key: string): number | null {
  const val = record[key];
  if (typeof val === 'number' && Number.isFinite(val as number)) {
    return val as number;
  }
  return null;
}

function readObjectRecord(raw: Object | null | undefined): Record<string, Object> | null {
  if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  return raw as Record<string, Object>;
}

function toSanitizedParams(raw: Object | null | undefined): Record<string, Object> | null {
  const rec = readObjectRecord(raw);
  if (rec === null) {
    return null;
  }
  const cleaned: Record<string, Object> = {};
  const entries = Object.entries(rec);
  let hasAny = false;
  for (let i = 0; i < entries.length; i++) {
    const val = sanitizeAttributeValue(entries[i][1]);
    if (val !== undefined && val !== null) {
      cleaned[entries[i][0]] = val;
      hasAny = true;
    }
  }
  return hasAny ? cleaned : null;
}

function captureMemorySnapshot(): MemoryUsageSnapshotRecord {
  let physical = 0;
  let available = 0;
  let allocated = 0;
  try {
    const nativeInfo = hidebug.getAppNativeMemInfo();
    physical = Number(nativeInfo.pss) * 1024;
  } catch {
    try {
      physical = Number(hidebug.getPss()) * 1024;
    } catch {
      physical = 0;
    }
  }
  try {
    const sysInfo = hidebug.getSystemMemInfo();
    available = Number(sysInfo.availableMem) * 1024;
  } catch {
    available = 0;
  }
  try {
    allocated = Number(hidebug.getNativeHeapAllocatedSize());
  } catch {
    allocated = physical;
  }
  return new MemoryUsageSnapshotRecord(physical, available, allocated);
}

export class AppMetricsModule extends Module {
  private readonly processSessionId: string = util.generateRandomUUID(true);
  private readonly startedMs: number = Date.now();
  private readonly startedIso: string = new Date(this.startedMs).toISOString();
  private marked: Set<string> = new Set();
  private startupRecordingStopped: boolean = false;
  private globalAttributes: Record<string, Object> | null = null;
  private store: AppMetricsStore | null = null;
  private mainSession: ExpoAppMetricsSession | null = null;
  private mainSessionRecord: PersistedSessionRecord | null = null;
  private foregroundSession: ExpoAppMetricsSession | null = null;
  private foregroundSessionRecord: PersistedSessionRecord | null = null;
  private sessionSequence: number = 0;
  private faultIngestPromise: Promise<void> = Promise.resolve();

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAppMetrics');
      Events('__networkObserversChanged');

      OnCreate(() => {
        const store = this.ensureStore();
        store.load();
        store.deactivateOrphanSessionsBefore(this.startedIso);
        this.ensureMainSession();
        this.openForegroundSession();
        store.drainPendingErrors();
        this.faultIngestPromise = store.ingestFaultLoggerCrashesAsync();
        ExpoNetworkRequestMonitor.shared.setActiveChangeHandler((active: boolean) => {
          const payload: Record<string, Object> = {};
          payload['active'] = active;
          this.sendEvent('__networkObserversChanged', payload);
        });
      });

      OnAppEntersForeground(() => {
        this.openForegroundSession();
      });

      OnAppEntersBackground(() => {
        this.startupRecordingStopped = true;
        this.closeForegroundSession();
      });

      OnDestroy(() => {
        ExpoNetworkRequestMonitor.shared.setActiveChangeHandler(null);
        this.closeForegroundSession();
        const nowIso = new Date().toISOString();
        if (this.mainSession !== null) {
          this.mainSession.endDate = nowIso;
        }
        if (this.mainSessionRecord !== null) {
          this.mainSessionRecord.endDate = nowIso;
        }
        this.store?.save();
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
          const session = args[0] as ExpoAppMetricsSession;
          const record = this.store?.findSession(session.id) ?? null;
          if (record !== null) {
            return record.endDate === null;
          }
          return session.endDate === null;
        });
        AsyncFunction('getEndDate', async (args: Object[]): Promise<string | null> => {
          const session = args[0] as ExpoAppMetricsSession;
          const record = this.store?.findSession(session.id) ?? null;
          if (record !== null) {
            return record.endDate;
          }
          return session.endDate;
        });
        AsyncFunction('getMetrics', async (args: Object[]): Promise<MetricRecord[]> => {
          const session = args[0] as ExpoAppMetricsSession;
          return this.ensureStore().getMetricsForSession(session.id);
        });
        AsyncFunction('getLogs', async (args: Object[]): Promise<LogRecordItem[]> => {
          const session = args[0] as ExpoAppMetricsSession;
          return this.ensureStore().getLogsForSession(session.id);
        });
        AsyncFunction('addMetric', async (args: Object[]): Promise<null> => {
          const session = args[0] as ExpoAppMetricsSession;
          const raw = args.length > 1 ? args[1] : undefined;
          this.appendMetricRecord(session.id, raw);
          return null;
        });
      });

      Class('NetworkRequestObserver', () => {
        Constructor((args: Object[]): ExpoNetworkRequestObserver => {
          return new ExpoNetworkRequestObserver(args.length > 0 ? args[0] : null);
        });
        Events('requestStarted', 'requestCompleted');
        Function('setFilter', (args: Object[]): null => {
          const observer = args[0] as ExpoNetworkRequestObserver;
          observer.setFilter(args.length > 1 ? args[1] : null);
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
        await this.faultIngestPromise;
        const inactive = this.ensureStore().getInactiveSessions();
        const result: DebugSessionRecord[] = [];
        for (let i = 0; i < inactive.length; i++) {
          const s = inactive[i];
          result.push(
            new DebugSessionRecord(
              s.id,
              s.type,
              s.startDate,
              s.endDate,
              s.metrics.slice(),
              s.logs.slice(),
              s.crashReport
            )
          );
        }
        return result;
      });

      AsyncFunction('getAllCrashReports', async (): Promise<CrashReportRecord[]> => {
        await this.faultIngestPromise;
        return this.ensureStore().getAllCrashReports();
      });

      Function('markFirstRender', (): null => {
        return this.markStartup('timeToFirstRender', undefined, false);
      });

      Function('markInteractive', (args: Object[]): null => {
        return this.markStartup(
          'timeToInteractive',
          args.length > 0 ? args[0] : undefined,
          true
        );
      });

      Function('setGlobalAttributes', (args: Object[]): null => {
        const sanitized = sanitizeLogEventAttributes(args.length > 0 ? args[0] : undefined);
        this.globalAttributes = sanitized.attributes;
        return null;
      });

      Function('logEvent', (args: Object[]): null => {
        const rawName = args.length > 0 && typeof args[0] === 'string' ? (args[0] as string) : '';
        const validatedName = validateEventName(rawName);
        if (validatedName === null) {
          return null;
        }
        const options = args.length > 1 ? readObjectRecord(args[1]) : null;
        const body = validateEventBody(options !== null ? readOptionalString(options, 'body') : null);
        const displayName = validateDisplayName(
          options !== null ? readOptionalString(options, 'displayName') : null
        );
        const severity = validateSeverity(
          options !== null ? readOptionalString(options, 'severity') : null
        );
        const sanitized = sanitizeLogEventAttributes(options !== null ? options['attributes'] : null);
        const withDisplay = withDisplayNameAttribute(sanitized.attributes, displayName);
        const merged = mergeAttributes(this.globalAttributes, withDisplay);

        const record = new LogRecordItem(validatedName, body, severity, merged);
        this.appendLogToActiveSessions(record);
        return null;
      });

      Function('reportError', (args: Object[]): null => {
        const raw = args.length > 0 ? readObjectRecord(args[0]) : null;
        if (raw === null) {
          return null;
        }
        const source = readOptionalString(raw, 'source') ?? 'global';
        const errorType = readOptionalString(raw, 'type');
        const message = readOptionalString(raw, 'message') ?? '';
        const stacktrace = readOptionalString(raw, 'stacktrace');
        const componentStack = readOptionalString(raw, 'componentStack');
        const isFatal = raw['isFatal'] === true;
        const nowIso = new Date().toISOString();
        const mainSession = this.ensureMainSession();

        if (isFatal) {
          this.ensureStore().writePendingErrorSync(
            new PendingErrorRecord(
              mainSession.id,
              source,
              errorType,
              message,
              stacktrace,
              componentStack,
              nowIso
            )
          );
          return null;
        }
        const logRecord = buildExceptionLogRecord(
          source,
          errorType,
          message,
          stacktrace,
          componentStack,
          false,
          nowIso
        );
        this.appendLogToActiveSessions(logRecord);
        return null;
      });

      AsyncFunction('takeMemoryUsageSnapshotAsync', async (args: Object[]): Promise<MemoryUsageSnapshotRecord> => {
        const snapshot = captureMemorySnapshot();
        const sessionId = args.length > 0 && typeof args[0] === 'string' ? (args[0] as string) : '';
        if (sessionId.length > 0) {
          const store = this.ensureStore();
          const nowIso = new Date().toISOString();
          store.addMetric(sessionId, new MetricRecord(sessionId, 'memory', 'physical', snapshot.physical, nowIso));
          store.addMetric(sessionId, new MetricRecord(sessionId, 'memory', 'available', snapshot.available, nowIso));
        }
        return snapshot;
      });

      AsyncFunction('addCustomMetricToSession', async (args: Object[]): Promise<null> => {
        const raw = args.length > 0 ? readObjectRecord(args[0]) : null;
        if (raw === null) {
          return null;
        }
        const targetId = readOptionalString(raw, 'sessionId') ?? this.ensureMainSession().id;
        this.appendMetricRecord(targetId, raw);
        return null;
      });

      AsyncFunction('clearStoredEntries', async (): Promise<null> => {
        this.ensureMainSession();
        if (this.mainSessionRecord !== null) {
          this.ensureStore().clearAll(this.mainSessionRecord, this.foregroundSessionRecord);
        }
        this.marked.clear();
        this.startupRecordingStopped = false;
        return null;
      });

      Function('__hasActiveNetworkObservers', (): boolean => {
        return ExpoNetworkRequestMonitor.shared.hasObservers();
      });

      Function('__reportXhrRequestStarted', (args: Object[]): null => {
        if (args.length < 4) {
          return null;
        }
        const id = String(args[0]);
        const url = String(args[1]);
        const method = String(args[2]);
        const startedAtMs = typeof args[3] === 'number' ? (args[3] as number) : Date.now();
        ExpoNetworkRequestMonitor.shared.handleStarted(
          new ExpoNetworkRequestStarted(id, url, method, startedAtMs)
        );
        return null;
      });

      Function('__reportXhrRequestCompleted', (args: Object[]): null => {
        if (args.length < 8) {
          return null;
        }
        const id = String(args[0]);
        const url = String(args[1]);
        const method = String(args[2]);
        const statusCode =
          typeof args[3] === 'number' && Number.isFinite(args[3] as number) ? (args[3] as number) : null;
        const errorDescription = typeof args[4] === 'string' ? (args[4] as string) : null;
        const startedAtMs = typeof args[5] === 'number' ? (args[5] as number) : Date.now();
        const completedAtMs = typeof args[6] === 'number' ? (args[6] as number) : Date.now();
        const totalDuration =
          typeof args[7] === 'number' && Number.isFinite(args[7] as number) ? (args[7] as number) : 0;
        ExpoNetworkRequestMonitor.shared.handleCompleted(
          new ExpoNetworkRequestCompleted(
            id,
            url,
            method,
            statusCode,
            null,
            null,
            null,
            errorDescription,
            startedAtMs,
            completedAtMs,
            totalDuration,
            []
          )
        );
        return null;
      });
    });
  }

  private ensureStore(): AppMetricsStore {
    if (this.store === null) {
      this.store = new AppMetricsStore(this.appContext.ability);
    }
    return this.store;
  }

  private ensureMainSession(): ExpoAppMetricsSession {
    if (this.mainSession === null) {
      this.mainSession = new ExpoAppMetricsSession(this.processSessionId, 'main', this.startedIso);
      this.mainSessionRecord = new PersistedSessionRecord(this.processSessionId, 'main', this.startedIso);
      this.ensureStore().registerSession(this.mainSessionRecord);
    }
    return this.mainSession;
  }

  private openForegroundSession(): void {
    if (this.foregroundSession !== null) {
      return;
    }
    this.sessionSequence += 1;
    const id = this.processSessionId + '-fg-' + String(this.sessionSequence);
    const nowIso = new Date().toISOString();
    this.foregroundSession = new ExpoAppMetricsSession(id, 'foreground', nowIso);
    this.foregroundSessionRecord = new PersistedSessionRecord(id, 'foreground', nowIso);
    this.ensureStore().registerSession(this.foregroundSessionRecord);
  }

  private closeForegroundSession(): void {
    if (this.foregroundSession === null) {
      return;
    }
    const nowIso = new Date().toISOString();
    this.foregroundSession.endDate = nowIso;
    if (this.foregroundSessionRecord !== null) {
      this.foregroundSessionRecord.endDate = nowIso;
    }
    this.foregroundSession = null;
    this.foregroundSessionRecord = null;
    this.store?.save();
  }

  private appendLogToActiveSessions(record: LogRecordItem): void {
    const store = this.ensureStore();
    const main = this.ensureMainSession();
    store.addLog(main.id, record);
    if (this.foregroundSession !== null) {
      store.addLog(this.foregroundSession.id, record);
    }
  }

  private appendMetricRecord(sessionId: string, raw: Object | null | undefined): void {
    const rec = readObjectRecord(raw);
    if (rec === null) {
      return;
    }
    const category = readOptionalString(rec, 'category') ?? 'custom';
    const name = readOptionalString(rec, 'name') ?? '';
    const value = readOptionalNumber(rec, 'value') ?? 0;
    const timestamp = readOptionalString(rec, 'timestamp') ?? new Date().toISOString();
    const routeName = readOptionalString(rec, 'routeName');
    const eventParams = toSanitizedParams(rec['params']);
    const mergedParams = mergeAttributes(this.globalAttributes, eventParams);
    this.ensureStore().addMetric(
      sessionId,
      new MetricRecord(sessionId, category, name, value, timestamp, routeName, mergedParams)
    );
  }

  private markStartup(name: string, attrs: Object | null | undefined, stopAfter: boolean): null {
    if (this.startupRecordingStopped || this.marked.has(name)) {
      return null;
    }
    this.marked.add(name);
    const seconds = Math.max(0, Date.now() - this.startedMs) / 1000.0;
    const rec = readObjectRecord(attrs);
    const routeName = rec !== null ? readOptionalString(rec, 'routeName') : null;
    const eventParams = rec !== null ? toSanitizedParams(rec['params']) : null;
    const mergedParams = mergeAttributes(this.globalAttributes, eventParams);
    const main = this.ensureMainSession();
    this.ensureStore().addMetric(
      main.id,
      new MetricRecord(main.id, 'appStartup', name, seconds, new Date().toISOString(), routeName, mergedParams)
    );
    if (stopAfter) {
      this.startupRecordingStopped = true;
    }
    return null;
  }
}
