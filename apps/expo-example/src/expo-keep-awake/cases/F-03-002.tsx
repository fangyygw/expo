import { StyleSheet, Text, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const TAG = 'expo-demo-awake-release';
const expected = '前置校验激活→释放后原生常亮状态恢复初始值；静置超过自动熄屏时长后屏幕正常熄灭。';

type NativeKeepAwake = {
  isActivated?: () => Promise<boolean>;
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError('此设备不支持屏幕常亮。');
    }
    const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
    const before = typeof native?.isActivated === 'function' ? await native.isActivated() : null;
    await API.activateKeepAwakeAsync(TAG);
    let during: boolean | null = null;
    try {
      during = typeof native?.isActivated === 'function' ? await native.isActivated() : null;
      if (during === false) {
        throw new Error('激活专用标签后原生常亮状态为 false。');
      }
    } finally {
      await API.deactivateKeepAwake(TAG);
    }
    const after = typeof native?.isActivated === 'function' ? await native.isActivated() : null;
    if (before !== null && after !== before) {
      throw new Error(`释放标签后原生常亮未恢复（初始=${before}，释放后=${after}）。`);
    }
    return `1) 初始=${String(before)} → 2) activate(${TAG})=${String(during)} → 3) deactivate=${String(after)}，请静置观察自动熄屏。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'设备设有有限的自动熄屏时间，关闭常亮开发选项，且无其他常亮标签。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「释放常亮标签」，程序会先激活再释放专用测试标签并断言原生状态恢复。'}</Text>
          <Text style={styles.text}>{'2. 静置超过系统自动熄屏时长，确认屏幕正常恢复自动熄屏。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="释放常亮标签">
        <ActionButton
          label="释放常亮标签"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
