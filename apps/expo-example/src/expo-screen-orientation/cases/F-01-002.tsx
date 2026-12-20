import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as Orientation from 'expo-screen-orientation';

const { OrientationLock } = Orientation;

export async function verify() {
  const previous = await Orientation.getOrientationLockAsync();
  const steps: string[] = [`初始策略: ${OrientationLock[previous]}`];
  try {
    for (const lock of [OrientationLock.PORTRAIT_UP, OrientationLock.LANDSCAPE_LEFT]) {
      await Orientation.lockAsync(lock);
      const actual = await Orientation.getOrientationLockAsync();
      if (actual !== lock) throw new Error(`预期 ${OrientationLock[lock]}，实际 ${OrientationLock[actual]}。`);
      steps.push(`锁定 ${OrientationLock[lock]} → 读回 ${OrientationLock[actual]}`);
    }
    await Orientation.unlockAsync();
    const actual = await Orientation.getOrientationLockAsync();
    if (actual !== OrientationLock.DEFAULT) throw new Error(`解锁后策略为 ${OrientationLock[actual]}。`);
    steps.push(`解锁 → 读回 ${OrientationLock[actual]}`);
    return steps.join('\n');
  } finally {
    if (previous === OrientationLock.DEFAULT) {
      await Orientation.unlockAsync();
    } else if (await Orientation.supportsOrientationLockAsync(previous)) {
      await Orientation.lockAsync(previous);
    } else {
      await Orientation.unlockAsync();
    }
  }
}

export default function OrientationLockCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用可调用方向锁定接口。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「运行方向检查」，观察横竖屏切换。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>竖屏、横屏策略读回一致，解锁读回 DEFAULT。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="锁定与解锁">
        <ActionButton label={'运行方向检查'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="竖屏、横屏策略读回一致，解锁读回 DEFAULT。" state={state} />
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
