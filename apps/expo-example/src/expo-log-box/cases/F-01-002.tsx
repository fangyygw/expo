import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { diagnostics } from '../../validation/harmonyExtras';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'diagnostics.isEnabled() 返回布尔值且 addMessageListener 订阅对象支持 remove()；未提供该伴生诊断入口的平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const api = diagnostics();
    const enabled = api.isEnabled();
    assertResult(typeof enabled === 'boolean', 'isEnabled() 未返回布尔值。');
    const sub = api.addMessageListener(() => {});
    try {
      assertResult(typeof sub.remove === 'function', '订阅对象缺少 remove()。');
      return `isEnabled()=${String(enabled)}\naddMessageListener / remove 校验通过`;
    } finally {
      sub.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'诊断开关与事件监听由 @expo/log-box 伴生包提供；未提供该入口的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查诊断开关与监听」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的开关状态与监听释放结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="诊断开关与消息监听生命周期">
        <ActionButton
          label="检查诊断开关与监听"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
