import { CaseResult, useCaseResult } from '@/src/registry';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import * as Orientation from 'expo-screen-orientation';

const { OrientationLock } = Orientation;

export async function verify() {
  const expected = [
    [OrientationLock.DEFAULT, true],
    [OrientationLock.ALL, true],
    [OrientationLock.PORTRAIT, true],
    [OrientationLock.PORTRAIT_UP, true],
    [OrientationLock.PORTRAIT_DOWN, true],
    [OrientationLock.LANDSCAPE, true],
    [OrientationLock.LANDSCAPE_LEFT, true],
    [OrientationLock.LANDSCAPE_RIGHT, true],
    [OrientationLock.OTHER, false],
    [OrientationLock.UNKNOWN, false],
  ] as const;
  const isIOS = Platform.OS === 'ios';
  const supportResults = new Map<Orientation.OrientationLock, boolean>();
  for (const [lock, supported] of expected) {
    const actual = await Orientation.supportsOrientationLockAsync(lock);
    supportResults.set(lock, actual);
    if (
      isIOS &&
      (lock === OrientationLock.PORTRAIT ||
        lock === OrientationLock.PORTRAIT_DOWN ||
        lock === OrientationLock.ALL)
    ) {
      if (typeof actual !== 'boolean') {
        throw new Error(`${OrientationLock[lock]} 返回非布尔值（实际 ${String(actual)}）。`);
      }
      continue;
    }
    if (actual !== supported) {
      throw new Error(`${OrientationLock[lock]} 支持情况与预期不符（预期 ${supported}，实际 ${actual}）。`);
    }
  }
  if (isIOS && supportResults.get(OrientationLock.ALL) !== supportResults.get(OrientationLock.PORTRAIT_DOWN)) {
    throw new Error(
      `iOS 平台 ALL(${String(supportResults.get(OrientationLock.ALL))}) 与 PORTRAIT_DOWN(${String(supportResults.get(OrientationLock.PORTRAIT_DOWN))}) 支持判定不一致。`
    );
  }
  if (isIOS && supportResults.get(OrientationLock.PORTRAIT) !== supportResults.get(OrientationLock.PORTRAIT_DOWN)) {
    throw new Error(
      `iOS 平台 PORTRAIT(${String(supportResults.get(OrientationLock.PORTRAIT))}) 与 PORTRAIT_DOWN(${String(supportResults.get(OrientationLock.PORTRAIT_DOWN))}) 支持判定不一致。`
    );
  }
  const previous = await Orientation.getOrientationLockAsync();
  try {
    for (const lock of [-1, 0.5, NaN, OrientationLock.UNKNOWN]) {
      let rejected = false;
      try {
        await Orientation.lockAsync(lock);
      } catch {
        rejected = true;
      }
      if (await Orientation.getOrientationLockAsync() !== previous) {
        throw new Error(`非法策略 ${lock} 改变了当前锁定。`);
      }
      if (!rejected) throw new Error(`非法策略 ${lock} 未被拒绝。`);
    }
  } finally {
    if (await Orientation.getOrientationLockAsync() !== previous) {
      if (previous === OrientationLock.DEFAULT) await Orientation.unlockAsync();
      else if (await Orientation.supportsOrientationLockAsync(previous)) await Orientation.lockAsync(previous);
      else await Orientation.unlockAsync();
    }
  }
  if (
    Orientation.SizeClassIOS.UNKNOWN !== 0 ||
    Orientation.SizeClassIOS.COMPACT !== 1 ||
    Orientation.SizeClassIOS.REGULAR !== 2
  ) {
    throw new Error('SizeClassIOS 枚举值不符合规范。');
  }
  if (
    Orientation.WebOrientation.PORTRAIT_PRIMARY !== 'portrait-primary' ||
    Orientation.WebOrientationLock.LANDSCAPE_PRIMARY !== 'landscape-primary'
  ) {
    throw new Error('WebOrientation / WebOrientationLock 枚举值不符合规范。');
  }
  return `全部 ${expected.length} 项 OrientationLock 与 SizeClassIOS/WebOrientation 枚举判定一致，4 个非法值均被拒绝且保留原策略 ${OrientationLock[previous]}。`;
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
          <Text style={styles.specText}>全部 OrientationLock 支持判定符合当前平台规范，非法值被拒绝且原策略保持。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="策略支持与非法值">
        <ActionButton label={'检查支持范围'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="全部 OrientationLock 支持判定符合当前平台规范，非法值被拒绝且原策略保持。" state={state} />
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
