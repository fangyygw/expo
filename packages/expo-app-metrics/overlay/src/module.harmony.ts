import { requireNativeModule, SharedObject } from 'expo';
import { AppState } from 'react-native';

import { NetworkRequestObserver } from './NetworkRequestObserver.harmony';
import type { DebugSession, MetricInput, SessionType } from './types';

const native = requireNativeModule('ExpoAppMetrics');
class Session extends SharedObject {
  readonly id: string;
  readonly startDate: string;
  private end: string | null = null;
  constructor(
    readonly type: SessionType,
    sequence: number
  ) {
    super();
    this.id = sequence ? native.sessionId + '-' + sequence : native.sessionId;
    this.startDate = sequence ? new Date().toISOString() : native.startDate;
  }
  finish() {
    this.end = new Date().toISOString();
  }
  async isActive() {
    return !this.end;
  }
  async getEndDate() {
    return this.end;
  }
  async getMetrics() {
    return (await native.getMetrics()).filter(
      (row: { sessionId: string }) => row.sessionId === this.id
    );
  }
  async getLogs() {
    return (await native.getLogs()).filter(
      (row: { timestamp: string }) =>
        row.timestamp >= this.startDate && (!this.end || row.timestamp <= this.end)
    );
  }
  async addMetric(metric: MetricInput) {
    await native.addCustomMetricToSession({ ...metric, sessionId: this.id });
  }
}
const main = new Session('main', 0);
let sequence = 1;
let foreground: Session | null = new Session('foreground', sequence);
const inactive: Session[] = [];
AppState.addEventListener('change', (value) => {
  if (value === 'active' && !foreground) foreground = new Session('foreground', ++sequence);
  else if (value === 'background' && foreground) {
    foreground.finish();
    inactive.push(foreground);
    foreground = null;
    if (inactive.length > 30) inactive.shift();
  }
});

async function serializeInactiveSessions(): Promise<DebugSession[]> {
  const ordered = inactive.slice().reverse();
  return Promise.all(
    ordered.map(async (session): Promise<DebugSession> => ({
      id: session.id,
      type: session.type,
      startDate: session.startDate,
      endDate: await session.getEndDate(),
      metrics: await session.getMetrics(),
      logs: await session.getLogs(),
      crashReport: null,
    }))
  );
}

export default Object.assign(native, {
  NetworkRequestObserver,
  Session,
  getMainSession: () => main,
  getForegroundSession: async () => foreground,
  getInactiveSessions: serializeInactiveSessions,
});
