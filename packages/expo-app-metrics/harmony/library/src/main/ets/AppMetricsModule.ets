import { hidebug } from '@kit.PerformanceAnalysisKit';
import { util } from '@kit.ArkTS';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class Metric {
  public timestamp: string = new Date().toISOString();
  public name: string;
  public sessionId: string;
  public value: number;
  constructor(id: string,name: string,value: number) {
    this.name = name;
    this.sessionId = id;
    this.value = value;
  }
}
class Log {
  public timestamp: string = new Date().toISOString();
  public name: string;
  public attributes: Object;
  constructor(name: string,attributes: Object) {
    this.name = name;
    this.attributes = attributes;
  }
}
export class AppMetricsModule extends ExpoModule {
  public name: string = 'ExpoAppMetrics';
  private metrics: Object[] = [];
  private logs: Log[] = [];
  private errors: Object[] = [];
  private id: string = util.generateRandomUUID(true);
  private started: number = Date.now();
  private marked: Set<string> = new Set();
  private attributes: Object = new Map<string,string>();

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['sessionId'] = this.id;
    this.constants['startDate'] = new Date(this.started).toISOString();
    this.syncMethods.set('markFirstRender',() => this.mark('firstRender'));
    this.syncMethods.set('markInteractive',() => this.mark('interactive'));
    this.syncMethods.set('setGlobalAttributes',(args: Object[]) => {
      this.attributes = args[0];
      return null;
    });
    this.syncMethods.set('logEvent',(args: Object[]) => {
      this.logs.push(new Log(String(args[0]),args[1] ?? this.attributes));
      if (this.logs.length > 500) this.logs.shift();
      return null;
    });
    this.syncMethods.set('reportError',(args: Object[]) => {
      this.errors.push(args[0]);
      if (this.errors.length > 50) this.errors.shift();
      return null;
    });
    this.methods.set('takeMemoryUsageSnapshotAsync',async () => {
      const value = Number(hidebug.getPss()) * 1024;
      this.metrics.push(new Metric(this.id,'memoryUsage',value));
      return value;
    });
    this.methods.set('addCustomMetricToSession',async (args: Object[]): Promise<null> => {
      this.metrics.push(args[0]);
      if (this.metrics.length > 500) this.metrics.shift();
      return null;
    });
    this.methods.set('getMetrics',async () => this.metrics);
    this.methods.set('getLogs',async () => this.logs);
    this.methods.set('getAllCrashReports',async () => this.errors);
    this.methods.set('clearStoredEntries',async (): Promise<null> => {
      this.errors = [];
      this.logs = [];
      this.metrics = [];
      return null;
    });
  }

  private mark(name: string): null {
    if (!this.marked.has(name)) {
      this.marked.add(name);
      this.metrics.push(new Metric(this.id,name,Date.now() - this.started));
    }
    return null;
  }
}
