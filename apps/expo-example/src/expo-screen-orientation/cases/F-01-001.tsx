import { CaseResult, useCaseResult } from '@/src/registry';
import * as Orientation from 'expo-screen-orientation';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ActionButton, ActionRow, DataRow, Panel, json } from '../../ui';

export default function ReadOrientationCase() {
  const { width, height } = useWindowDimensions();
  const { state, run } = useCaseResult();
  const caseActions = [
    {
      label: '查询',
      run: async () => {
        const [orientation, lock, platformLock] = await Promise.all([
          Orientation.getOrientationAsync(),
          Orientation.getOrientationLockAsync(),
          Orientation.getPlatformOrientationLockAsync(),
        ]);
        const enums = {
          Orientation: Object.keys(Orientation.Orientation).length > 0,
          OrientationLock: Object.keys(Orientation.OrientationLock).length > 0,
          SizeClassIOS: Object.keys(Orientation.SizeClassIOS).length > 0,
          WebOrientation: Object.keys(Orientation.WebOrientation).length > 0,
          WebOrientationLock: Object.keys(Orientation.WebOrientationLock).length > 0,
        };
        const actual = {
          orientation: Orientation.Orientation[orientation],
          lock: Orientation.OrientationLock[lock],
          platformLock,
          window: `${Math.round(width)}×${Math.round(height)}`,
          enums,
        };
        if (
          typeof actual.orientation !== 'string' ||
          typeof actual.lock !== 'string' ||
          !platformLock ||
          !Object.values(enums).every(Boolean)
        ) {
          throw new Error(`方向接口返回无效数据：${json({ orientation, lock, platformLock, enums })}`);
        }
        return json(actual);
      },
    },
  ];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备上已打开用例页面。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「查询」。\n2. 对照页面的窗口尺寸、当前方向、锁定策略、平台参数及导出枚举校验结果。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>返回有效的屏幕方向、锁定策略、平台参数与全部导出枚举，Result 自动判定 PASS。</Text>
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
