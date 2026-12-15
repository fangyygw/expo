import { Component, useSyncExternalStore, type ReactNode } from 'react';
import { View } from 'react-native';

import { checkboxCases } from '../expo-checkbox/config';
import { fontCases } from '../expo-font/config';
import { glCases } from '../expo-gl/config';
import { findCaseComponent, type CaseComponent } from '../registry';
import { DriverContext, type CaseDriver } from './caseDriver';

type Job = { driver: CaseDriver; Screen: CaseComponent; code: string; key: string };
let current: Job | null = null;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function render(job: Job | null) {
  current = job;
  listeners.forEach((fn) => fn());
}
const snapshot = () => current;

class CaseBoundary extends Component<{ children: ReactNode; driver: CaseDriver }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.driver.fail(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function MountedCheckHost() {
  const job = useSyncExternalStore(subscribe, snapshot);
  if (!job) return null;
  const { Screen, driver } = job;
  return (
    <CaseBoundary key={job.key} driver={driver}>
      <DriverContext.Provider value={driver}>
        <View pointerEvents="none">
          <Screen id={job.code} />
        </View>
      </DriverContext.Provider>
    </CaseBoundary>
  );
}

// Reuse the example's actual screen, onPress handler and CaseResult. The two
// onContextCreate checks run without a press. A manual screen needs an explicit
// assertion on its measured output, never a pass based on mounting alone.
type Entry = [string, string, string | undefined, RegExp?];
const entries: Entry[] = [
  ['expo-checkbox', 'F-01-002', checkboxCases['F-01-002'].action],
  ['expo-font', 'F-01-003', fontCases['F-01-003'].action],
  ['expo-font', 'F-01-004', fontCases['F-01-004'].action],
  ['expo-gl', 'F-01-001', glCases['F-01-001'].action],
  ['expo-gl', 'F-01-002', undefined, /已清屏.*getError=0/],
  ['expo-gl', 'F-01-003', undefined, /三角形绘制成功.*getError=0/],
  ['expo-gl', 'F-02-001', glCases['F-02-001'].action],
  ['expo-gl', 'F-02-002', glCases['F-02-002'].action, /jpeg→.*webp→.*png→/],
  ['expo-gl', 'F-03-001', glCases['F-03-001'].action],
  ['expo-gl', 'F-03-003', glCases['F-03-003'].action],
  ['expo-video', 'F-03-002', '检查全屏往返'],
];

async function check([key, code, action, measurement]: Entry) {
  const Screen = findCaseComponent(code, key);
  if (!Screen || current) throw new Error('用例页面不存在或前一项尚未结束');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const driver: CaseDriver = {
        action,
        started: false,
        fail: reject,
        finish(output, manual) {
          if (!output || (manual && !measurement) || (measurement && !measurement.test(output))) {
            reject(new Error('缺少预期的实测结果 ' + output));
          } else {
            resolve(output);
          }
        },
      };
      timer = setTimeout(() => reject(new Error('未收到用例结果 ' + (action ?? code))), 11000);
      render({ key: key + '/' + code, code, Screen, driver });
    });
  } finally {
    clearTimeout(timer);
    render(null);
  }
}

export const mountedChecks = entries.map((entry) => {
  const [key, code, action] = entry;
  return {
    key,
    code,
    item: {
      name: key + ' ' + (action ?? code),
      expected: '原页面实测断言通过，绘制效果需另行目检',
      run: () => check(entry),
    },
  };
});
