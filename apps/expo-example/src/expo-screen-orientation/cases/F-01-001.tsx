import { CaseResult, useCaseResult } from '@/src/registry';
import * as Orientation from 'expo-screen-orientation';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ActionButton, ActionRow, DataRow, Panel, json } from '../../ui';

export default function ReadOrientationCase() {
  const { width, height } = useWindowDimensions();
  const { state, run } = useCaseResult();
  const caseActions = [{ label: '查询', run: async () => {
        const [orientation, lock, platformLock] = await Promise.all([
          Orientation.getOrientationAsync(), Orientation.getOrientationLockAsync(), Orientation.getPlatformOrientationLockAsync(),
        ]);
        const actual = { orientation: Orientation.Orientation[orientation], lock: Orientation.OrientationLock[lock], platformLock };
        if (typeof actual.orientation !== 'string' || typeof actual.lock !== 'string' || !platformLock) {
          throw new Error(`方向接口返回无效数据：${json({ orientation, lock, platformLock })}`);
        }
        return json(actual);
      } }];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备上已打开用例页面。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「查询」，对照页面的窗口尺寸与方向回读。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>返回屏幕方向、锁定策略及平台参数。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="方向与锁定策略">
        <DataRow label="当前窗口" value={`${Math.round(width)} × ${Math.round(height)}`} />
        <ActionRow>
          {caseActions.map(action => (
            <ActionButton
              key={action.label}
              label={action.label}
              disabled={state.phase === 'running'}
              onPress={() => void run(action.run)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="返回屏幕方向、锁定策略及平台参数。" state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
