import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';

const TAG = 'expo-demo-awake-compat';
const expected = '前置校验原生常亮已激活；保持页面超过休眠阈值期间屏幕仍点亮。';

type NativeKeepAwake = {
  isActivated?: () => Promise<boolean>;
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  useEffect(
    () => () => {
      void API.deactivateKeepAwake(TAG).catch(console.warn);
    },
    []
  );

  async function verify() {
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError('此设备不支持屏幕常亮。');
    }
    await API.activateKeepAwake(TAG);
    const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
    const activated = typeof native?.isActivated === 'function' ? await native.isActivated() : null;
    if (activated === false) {
      throw new Error('调用兼容方法 activateKeepAwake 后，原生常亮状态仍为 false。');
    }
    return `activateKeepAwake("${TAG}") 执行成功（原生 isActivated=${String(activated)}），请静置观察屏幕常亮。`;
  }

  async function release() {
    await API.deactivateKeepAwake(TAG);
    const native = requireOptionalNativeModule<NativeKeepAwake>('ExpoKeepAwake');
    const activated = typeof native?.isActivated === 'function' ? await native.isActivated() : null;
    return `已释放兼容测试标签 "${TAG}"（原生 isActivated=${String(activated)}）。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'设备设有有限的自动熄屏时间，关闭常亮开发选项。本用例验证已弃用兼容方法 activateKeepAwake。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「使用兼容方法激活常亮」，确认前置校验显示原生 isActivated=true。'}</Text>
          <Text style={styles.text}>{'2. 保持当前页面，静置超过系统熄屏时间确认屏幕仍亮起；测完可点击「释放兼容标签」或退出页面自动释放。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="使用兼容方法激活常亮">
        <ActionRow>
          <ActionButton
            label="使用兼容方法激活常亮"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          <ActionButton
            label="释放兼容标签"
            disabled={state.phase === 'running'}
            onPress={() => void run(release)}
          />
        </ActionRow>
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
