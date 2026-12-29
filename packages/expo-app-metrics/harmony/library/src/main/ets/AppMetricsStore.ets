import { bundleManager, common } from '@kit.AbilityKit';
import { fileIo } from '@kit.CoreFileKit';
import { FaultLogger } from '@kit.PerformanceAnalysisKit';
import { util } from '@kit.ArkTS';
import { buildExceptionLogRecord, LogRecordItem } from './AppMetricsValidation';

const MAX_INACTIVE_SESSIONS: number = 30;
const MAX_CRASH_REPORTS: number = 50;
const MAX_RECORDS_PER_SESSION: number = 500;
const MAX_STACK_FRAMES: number = 40;
const CRASH_ATTRIBUTION_GRACE_MS: number = 5000;

export class MetricRecord {
  public timestamp: string;
  public category: string;
  public name: string;
  public sessionId: string;
  public value: number;
  public routeName: string | null;
  public params: Record<string, Object> | null;

  constructor(
    sessionId: string,
    category: string,
    name: string,
    value: number,
    timestamp: string = new Date().toISOString(),
    routeName: string | null = null,
    params: Record<string, Object> | null = null
  ) {
    this.sessionId = sessionId;
    this.category = category;
    this.name = name;
    this.value = value;
    this.timestamp = timestamp;
    this.routeName = routeName;
    this.params = params;
  }
}

export class CallStackFrameRecord {
  public symbol: string | null;

  constructor(symbol: string | null) {
    this.symbol = symbol;
  }
}

export class CallStackRecord {
  public threadAttributed: boolean;
  public callStackRootFrames: CallStackFrameRecord[];

  constructor(threadAttributed: boolean, callStackRootFrames: CallStackFrameRecord[]) {
    this.threadAttributed = threadAttributed;
    this.callStackRootFrames = callStackRootFrames;
  }
}

export class CallStackTreeRecord {
  public callStacks: CallStackRecord[];

  constructor(callStacks: CallStackRecord[]) {
    this.callStacks = callStacks;
  }
}

export class CrashReportRecord {
  public signal: number | null;
  public terminationReason: string | null;
  public exceptionReason: string | null;
  public callStackTree: CallStackTreeRecord | null;
  public sessionId: string | null;
  public appVersion: string;
  public timestampBegin: string;
  public ingestedAt: string;

  constructor(
    signal: number | null,
    terminationReason: string | null,
    exceptionReason: string | null,
    callStackTree: CallStackTreeRecord | null,
    sessionId: string | null,
    appVersion: string,
    timestampBegin: string,
    ingestedAt: string
  ) {
    this.signal = signal;
    this.terminationReason = terminationReason;
    this.exceptionReason = exceptionReason;
    this.callStackTree = callStackTree;
    this.sessionId = sessionId;
    this.appVersion = appVersion;
    this.timestampBegin = timestampBegin;
    this.ingestedAt = ingestedAt;
  }
}

export class PersistedSessionRecord {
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
    endDate: string | null = null,
    metrics: MetricRecord[] = [],
    logs: LogRecordItem[] = [],
    crashReport: CrashReportRecord | null = null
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

export class PendingErrorRecord {
  public sessionId: string;
  public source: string;
  public errorType: string | null;
  public message: string;
  public stacktrace: string | null;
  public componentStack: string | null;
  public timestamp: string;

  constructor(
    sessionId: string,
    source: string,
    errorType: string | null,
    message: string,
    stacktrace: string | null,
    componentStack: string | null,
    timestamp: string
  ) {
    this.sessionId = sessionId;
    this.source = source;
    this.errorType = errorType;
    this.message = message;
    this.stacktrace = stacktrace;
    this.componentStack = componentStack;
    this.timestamp = timestamp;
  }
}

class PersistedStoreData {
  public sessions: PersistedSessionRecord[] = [];
  public crashReports: CrashReportRecord[] = [];
  public processedFaultKeys: string[] = [];
}

function parseSignalFromFault(reason: string, summary: string): number | null {
  const combined = (reason + ' ' + summary).toUpperCase();
  if (combined.includes('SIGSEGV')) {
    return 11;
  }
  if (combined.includes('SIGABRT')) {
    return 6;
  }
  if (combined.includes('SIGBUS')) {
    return 7;
  }
  if (combined.includes('SIGFPE')) {
    return 8;
  }
  if (combined.includes('SIGILL')) {
    return 4;
  }
  if (combined.includes('SIGTRAP')) {
    return 5;
  }
  return null;
}

function parseCallStackTree(summary: string, fullLog: string): CallStackTreeRecord | null {
  const source = summary.trim().length > 0 ? summary : fullLog;
  if (source.trim().length === 0) {
    return null;
  }
  const lines = source.split('\n');
  const frames: CallStackFrameRecord[] = [];
  for (let i = 0; i < lines.length && frames.length < MAX_STACK_FRAMES; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.length === 0) {
      continue;
    }
    frames.push(new CallStackFrameRecord(trimmed));
  }
  if (frames.length === 0) {
    return null;
  }
  return new CallStackTreeRecord([new CallStackRecord(true, frames)]);
}

function readAppVersion(): string {
  try {
    const info = bundleManager.getBundleInfoForSelfSync(bundleManager.BundleFlag.GET_BUNDLE_INFO_DEFAULT);
    return info.versionName.length > 0 ? info.versionName : 'unknown';
  } catch {
    return 'unknown';
  }
}

function ensureDirectory(dirPath: string): void {
  try {
    if (!fileIo.accessSync(dirPath)) {
      fileIo.mkdirSync(dirPath, true);
    }
  } catch {
    try {
      fileIo.mkdirSync(dirPath, true);
    } catch {
      // Directory already exists or storage unavailable.
    }
  }
}

function writeFileAtomicSync(targetPath: string, content: string): void {
  const tmpPath = targetPath + '.tmp';
  let file: fileIo.File | null = null;
  try {
    file = fileIo.openSync(
      tmpPath,
      fileIo.OpenMode.CREATE | fileIo.OpenMode.WRITE_ONLY | fileIo.OpenMode.TRUNC
    );
    fileIo.writeSync(file.fd, content);
    fileIo.closeSync(file);
    file = null;
    fileIo.renameSync(tmpPath, targetPath);
  } catch (error) {
    if (file !== null) {
      try {
        fileIo.closeSync(file);
      } catch {
        // Ignore close errors.
      }
    }
    try {
      fileIo.unlinkSync(tmpPath);
    } catch {
      // Ignore missing temp file.
    }
    const err = error as Error;
    console.warn('[AppMetrics] Failed to persist metrics store: ' + err.message);
  }
}

export class AppMetricsStore {
  private readonly baseDir: string;
  private readonly storePath: string;
  private readonly pendingDir: string;
  private data: PersistedStoreData = new PersistedStoreData();

  constructor(ability: common.UIAbilityContext) {
    this.baseDir = ability.filesDir + '/expo-app-metrics';
    this.storePath = this.baseDir + '/store.json';
    this.pendingDir = this.baseDir + '/pending-errors';
    ensureDirectory(this.baseDir);
    ensureDirectory(this.pendingDir);
  }

  public load(): void {
    try {
      if (!fileIo.accessSync(this.storePath)) {
        this.data = new PersistedStoreData();
        return;
      }
      const raw = fileIo.readTextSync(this.storePath);
      const parsed = JSON.parse(raw) as PersistedStoreData;
      const next = new PersistedStoreData();
      if (Array.isArray(parsed.sessions)) {
        for (let i = 0; i < parsed.sessions.length; i++) {
          const s = parsed.sessions[i];
          const metrics = Array.isArray(s.metrics) ? s.metrics : [];
          const logs = Array.isArray(s.logs) ? s.logs : [];
          next.sessions.push(
            new PersistedSessionRecord(
              s.id,
              s.type,
              s.startDate,
              s.endDate ?? null,
              metrics,
              logs,
              s.crashReport ?? null
            )
          );
        }
      }
      if (Array.isArray(parsed.crashReports)) {
        next.crashReports = parsed.crashReports;
      }
      if (Array.isArray(parsed.processedFaultKeys)) {
        next.processedFaultKeys = parsed.processedFaultKeys;
      }
      this.data = next;
    } catch {
      this.data = new PersistedStoreData();
    }
  }

  public save(): void {
    ensureDirectory(this.baseDir);
    const active: PersistedSessionRecord[] = [];
    const inactive: PersistedSessionRecord[] = [];
    for (let i = 0; i < this.data.sessions.length; i++) {
      const s = this.data.sessions[i];
      if (s.metrics.length > MAX_RECORDS_PER_SESSION) {
        s.metrics.splice(0, s.metrics.length - MAX_RECORDS_PER_SESSION);
      }
      if (s.logs.length > MAX_RECORDS_PER_SESSION) {
        s.logs.splice(0, s.logs.length - MAX_RECORDS_PER_SESSION);
      }
      if (s.endDate === null) {
        active.push(s);
      } else {
        inactive.push(s);
      }
    }
    if (inactive.length > MAX_INACTIVE_SESSIONS) {
      inactive.splice(0, inactive.length - MAX_INACTIVE_SESSIONS);
    }
    this.data.sessions = inactive.concat(active);
    if (this.data.crashReports.length > MAX_CRASH_REPORTS) {
      this.data.crashReports.splice(MAX_CRASH_REPORTS, this.data.crashReports.length - MAX_CRASH_REPORTS);
    }
    if (this.data.processedFaultKeys.length > 200) {
      this.data.processedFaultKeys.splice(0, this.data.processedFaultKeys.length - 200);
    }
    writeFileAtomicSync(this.storePath, JSON.stringify(this.data));
  }

  public registerSession(session: PersistedSessionRecord): void {
    if (this.findSession(session.id) === null) {
      this.data.sessions.push(session);
      this.save();
    }
  }

  public findSession(sessionId: string): PersistedSessionRecord | null {
    for (let i = 0; i < this.data.sessions.length; i++) {
      if (this.data.sessions[i].id === sessionId) {
        return this.data.sessions[i];
      }
    }
    return null;
  }

  public deactivateOrphanSessionsBefore(cutoffIso: string): void {
    const nowIso = new Date().toISOString();
    let changed = false;
    for (let i = 0; i < this.data.sessions.length; i++) {
      const s = this.data.sessions[i];
      if (s.endDate === null && s.startDate < cutoffIso) {
        s.endDate = nowIso;
        changed = true;
      }
    }
    if (changed) {
      this.save();
    }
  }

  public addMetric(sessionId: string, metric: MetricRecord): void {
    const session = this.findSession(sessionId);
    if (session === null) {
      return;
    }
    session.metrics.push(metric);
    if (session.metrics.length > MAX_RECORDS_PER_SESSION) {
      session.metrics.shift();
    }
    this.save();
  }

  public addLog(sessionId: string, log: LogRecordItem): void {
    const session = this.findSession(sessionId);
    if (session === null) {
      return;
    }
    session.logs.push(log);
    if (session.logs.length > MAX_RECORDS_PER_SESSION) {
      session.logs.shift();
    }
    this.save();
  }

  public getMetricsForSession(sessionId: string): MetricRecord[] {
    const session = this.findSession(sessionId);
    return session === null ? [] : session.metrics.slice();
  }

  public getLogsForSession(sessionId: string): LogRecordItem[] {
    const session = this.findSession(sessionId);
    return session === null ? [] : session.logs.slice();
  }

  public getInactiveSessions(): PersistedSessionRecord[] {
    const result: PersistedSessionRecord[] = [];
    for (let i = this.data.sessions.length - 1; i >= 0; i--) {
      const s = this.data.sessions[i];
      if (s.endDate !== null) {
        result.push(s);
      }
    }
    return result;
  }

  public getAllCrashReports(): CrashReportRecord[] {
    return this.data.crashReports.slice();
  }

  public writePendingErrorSync(record: PendingErrorRecord): void {
    ensureDirectory(this.pendingDir);
    const filename = String(Date.now()) + '-' + util.generateRandomUUID(true) + '.json';
    const fullPath = this.pendingDir + '/' + filename;
    let file: fileIo.File | null = null;
    try {
      file = fileIo.openSync(
        fullPath,
        fileIo.OpenMode.CREATE | fileIo.OpenMode.WRITE_ONLY | fileIo.OpenMode.TRUNC
      );
      fileIo.writeSync(file.fd, JSON.stringify(record));
      fileIo.closeSync(file);
    } catch (error) {
      if (file !== null) {
        try {
          fileIo.closeSync(file);
        } catch {
          // Ignore close errors.
        }
      }
      const err = error as Error;
      console.warn('[AppMetrics] Failed to persist fatal JS error: ' + err.message);
    }
  }

  public drainPendingErrors(): void {
    ensureDirectory(this.pendingDir);
    let files: string[] = [];
    try {
      files = fileIo.listFileSync(this.pendingDir);
    } catch {
      return;
    }
    let changed = false;
    for (let i = 0; i < files.length; i++) {
      const name = files[i];
      if (!name.endsWith('.json')) {
        continue;
      }
      const fullPath = this.pendingDir + '/' + name;
      try {
        const raw = fileIo.readTextSync(fullPath);
        const pending = JSON.parse(raw) as PendingErrorRecord;
        const session = this.findSession(pending.sessionId);
        if (session !== null) {
          const log = buildExceptionLogRecord(
            pending.source,
            pending.errorType ?? null,
            pending.message,
            pending.stacktrace ?? null,
            pending.componentStack ?? null,
            true,
            pending.timestamp
          );
          session.logs.push(log);
          if (session.logs.length > MAX_RECORDS_PER_SESSION) {
            session.logs.shift();
          }
          changed = true;
        }
      } catch {
        // Ignore malformed pending error entry and remove it.
      }
      try {
        fileIo.unlinkSync(fullPath);
      } catch {
        // Ignore deletion failure.
      }
    }
    if (changed) {
      this.save();
    }
  }

  public async ingestFaultLoggerCrashesAsync(): Promise<void> {
    let entries: FaultLogger.FaultLogInfo[] = [];
    try {
      entries = await FaultLogger.query(FaultLogger.FaultType.NO_SPECIFIC);
    } catch {
      return;
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      return;
    }
    const processed = new Set<string>(this.data.processedFaultKeys);
    const appVersion = readAppVersion();
    const ingestedAt = new Date().toISOString();
    let changed = false;

    for (let i = 0; i < entries.length; i++) {
      const info = entries[i];
      const key = String(info.pid) + ':' + String(info.timestamp) + ':' + String(info.type);
      if (processed.has(key)) {
        continue;
      }
      processed.add(key);
      this.data.processedFaultKeys.push(key);

      const timestampMs = info.timestamp > 0 ? info.timestamp : Date.now();
      const timestampBegin = new Date(timestampMs).toISOString();
      const attributedSession = this.attributeCrashSession(timestampMs);
      const signal = parseSignalFromFault(info.reason ?? '', info.summary ?? '');
      const reason = info.reason && info.reason.length > 0 ? info.reason : null;
      const summary = info.summary && info.summary.length > 0 ? info.summary : null;
      const stackTree = parseCallStackTree(info.summary ?? '', info.fullLog ?? '');

      const report = new CrashReportRecord(
        signal,
        reason,
        summary,
        stackTree,
        attributedSession !== null ? attributedSession.id : null,
        appVersion,
        timestampBegin,
        ingestedAt
      );
      this.data.crashReports.unshift(report);
      if (attributedSession !== null && attributedSession.crashReport === null) {
        attributedSession.crashReport = report;
      }
      changed = true;
    }

    if (changed) {
      this.save();
    }
  }

  private attributeCrashSession(timestampMs: number): PersistedSessionRecord | null {
    const inactive = this.getInactiveSessions();
    for (let i = 0; i < inactive.length; i++) {
      const session = inactive[i];
      const startMs = Date.parse(session.startDate);
      const endMs = session.endDate !== null ? Date.parse(session.endDate) : Number.NaN;
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
        continue;
      }
      if (timestampMs >= startMs && timestampMs <= endMs + CRASH_ATTRIBUTION_GRACE_MS) {
        return session;
      }
    }
    return null;
  }

  public clearAll(
    activeMainSession: PersistedSessionRecord,
    activeForegroundSession: PersistedSessionRecord | null
  ): void {
    activeMainSession.metrics = [];
    activeMainSession.logs = [];
    activeMainSession.crashReport = null;
    const nextSessions: PersistedSessionRecord[] = [activeMainSession];
    if (activeForegroundSession !== null) {
      activeForegroundSession.metrics = [];
      activeForegroundSession.logs = [];
      activeForegroundSession.crashReport = null;
      nextSessions.push(activeForegroundSession);
    }
    this.data.sessions = nextSessions;
    this.data.crashReports = [];
    this.clearPendingErrors();
    this.save();
  }

  private clearPendingErrors(): void {
    try {
      const files = fileIo.listFileSync(this.pendingDir);
      for (let i = 0; i < files.length; i++) {
        try {
          fileIo.unlinkSync(this.pendingDir + '/' + files[i]);
        } catch {
          // Ignore individual unlink failure.
        }
      }
    } catch {
      // Directory may not exist yet.
    }
  }
}
