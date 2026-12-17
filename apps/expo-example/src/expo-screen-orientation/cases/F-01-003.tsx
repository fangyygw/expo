import { CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as Orientation from 'expo-screen-orientation';

const { OrientationLock } = Orientation;

export async function verify() {
  const expected = [
    [OrientationLock.DEFAULT, true],
    [OrientationLock.PORTRAIT_UP, true],
    [OrientationLock.LANDSCAPE_LEFT, true],
    [OrientationLock.OTHER, false],
    [OrientationLock.UNKNOWN, false],
  ] as const;
  for (const [lock, supported] of expected) {
    if (await Orientation.supportsOrientationLockAsync(lock) !== supported) {
      throw new Error(`${OrientationLock[lock]} 支持情况与预期不符。`);
    }
  }
  const previous = await Orientation.getOrientationLockAsync();
  for (const lock of [-1, 0.5, NaN, OrientationLock.UNKNOWN]) {
    let rejected = false;
    try {
      await Orientation.lockAsync(lock);
    } catch {
      rejected = true;
    }
    if (await Orientation.getOrientationLockAsync() !== previous) {
      if (previous === OrientationLock.DEFAULT) await Orientation.unlockAsync();
      else if (await Orientation.supportsOrientationLockAsync(previous)) await Orientation.lockAsync(previous);
      throw new Error(`非法策略 ${lock} 改变了当前锁定。`);
    }
    if (!rejected) throw new Error(`非法策略 ${lock} 未被拒绝。`);
  }
  return '支持范围与预期一致，四个非法值均被拒绝且保留原策略。';
}

export default function OrientationSupportCase() {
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
          <Text style={styles.specText}>点击「检查支持范围」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>支持结果符合 Harmony 模块约定，非法值被拒绝且原策略保持。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="策略支持与非法值">
        <ActionButton label={'检查支持范围'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="支持结果符合 Harmony 模块约定，非法值被拒绝且原策略保持。" state={state} />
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
