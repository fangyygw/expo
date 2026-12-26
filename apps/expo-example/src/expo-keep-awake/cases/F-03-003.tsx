import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Web 浏览器返回 Wake Lock 的 release 事件；iOS / Android / HarmonyOS 显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (API.KeepAwakeEventState?.RELEASE !== 'release') {
      throw new Error(`KeepAwakeEventState.RELEASE 枚举异常：${String(API.KeepAwakeEventState?.RELEASE)}`);
    }
    if (Platform.OS !== 'web') {
      throw new CaseConditionError(
        `该 API（addListener）为 Web 平台特有（@platform web，依赖浏览器 Screen Wake Lock API），当前平台（${Platform.OS}）不适用（已验证 KeepAwakeEventState.RELEASE === "release"）。`
      );
    }
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError('当前浏览器不支持 Screen Wake Lock API。');
    }
    const tag = 'expo-demo-awake-listener';
    let released = false;
    await API.activateKeepAwakeAsync(tag);
    try {
      const subscription = API.addListener(tag, ({ state: eventState }) => {
        released ||= eventState === API.KeepAwakeEventState.RELEASE;
      });
      try {
        const deadline = Date.now() + 20000;
        while (!released && Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        assertResult(released, '没有收到浏览器释放常亮锁的事件。');
        return 'state：release';
      } finally {
        subscription.remove();
      }
    } finally {
      await API.deactivateKeepAwake(tag);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'仅 Web 平台适用（@platform web），浏览器需支持 Wake Lock API；iOS / Android / HarmonyOS 不支持此事件。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「监听 Web 常亮释放」。'}</Text>
          <Text style={styles.text}>{'2. Web 端切至其他标签页 2 秒后切回查看结果；原生移动端直接核对 Result 显示「条件不满足」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="监听 Web 常亮释放">
        <ActionButton
          label="监听 Web 常亮释放"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
