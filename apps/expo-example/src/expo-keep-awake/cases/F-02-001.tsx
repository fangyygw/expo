import { CaseResult, useCaseResult } from '@/src/registry';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { StyleSheet, Text, View } from 'react-native';
import { isAvailableAsync, useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';

import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '前置校验原生常亮状态随 Hook 挂载→true、卸载→恢复；目视确认挂载常亮、卸载恢复自动熄屏。';

type NativeKeepAwake = {
  isActivated?: () => Promise<boolean>;
};

async function readNativeActivated(): Promise<boolean | null> {
  const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
  if (typeof native?.isActivated === 'function') {
    return await native.isActivated();
  }
  return null;
}

function KeepAwakeHook() {
  useKeepAwake('expo-keep-awake-case-hook');
  return <DataRow label="常亮组件" value="已挂载（useKeepAwake 生效中）" />;
}

export default function KeepAwakeHookCase() {
  const [mounted, setMounted] = useState(false);
  const [nativeActive, setNativeActive] = useState<string>('未查询');
  const initialActive = useRef<boolean | null>(null);
  const { state, run } = useCaseResult();

  useEffect(() => {
    void readNativeActivated().then((value) => {
      initialActive.current = value;
      if (value !== null) setNativeActive(String(value));
    });
  }, []);

  function toggleMount() {
    const nextMounted = !mounted;
    setMounted(nextMounted);
    void run(async () => {
      if (!(await isAvailableAsync())) {
        throw new Error('isAvailableAsync() 返回 false，设备不支持常亮。');
      }
      // Allow React effect inside useKeepAwake to settle and native queue to flush.
      await new Promise((resolve) => setTimeout(resolve, 120));
      const current = await readNativeActivated();
      if (current !== null) {
        setNativeActive(String(current));
        if (nextMounted && !current) {
          throw new Error('挂载 useKeepAwake 后原生 isActivated 应为 true，实际为 false。');
        }
        if (!nextMounted && initialActive.current !== null && current !== initialActive.current) {
          throw new Error(
            `卸载 useKeepAwake 后原生状态未恢复（预期 ${initialActive.current}，实际 ${current}）。`
          );
        }
      }
      return nextMounted
        ? `已挂载 useKeepAwake（原生 isActivated=${String(current)}），请静置观察屏幕保持常亮。`
        : `已卸载 useKeepAwake（原生 isActivated=${String(current)}），请静置观察恢复自动熄屏。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>{'系统已设置有限的自动熄屏时间，且没有其他常亮标签。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{'1. 点击「挂载常亮」，确认原生常亮状态变为 true，静置超过熄屏时间确认屏幕不熄灭。'}</Text>
          <Text style={styles.specText}>{'2. 点击「卸载常亮」，确认原生常亮状态恢复，再次静置确认屏幕自动熄屏。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="常亮 Hook">
        {mounted ? <KeepAwakeHook /> : <DataRow label="常亮组件" value="未挂载" />}
        <DataRow label="原生常亮状态" value={nativeActive} />
        <ActionButton
          label={mounted ? '卸载常亮' : '挂载常亮'}
          disabled={state.phase === 'running'}
          onPress={toggleMount}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  specHeading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  specText: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
