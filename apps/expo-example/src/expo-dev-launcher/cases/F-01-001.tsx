import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected =
  '普通包未启用启动器时拒绝 ERR_DEV_CLIENT_DISABLED；开发包返回历史记录数组；未集成伴生入口的平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'在普通包或 --dev-client 开发包中运行，仅查询启动器状态与隔离保护，不切换当前项目。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查开发容器状态」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的隔离拦截结果或开发包历史记录状态。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查启动器可用性与普通包隔离">
        <ActionButton
          label="检查开发容器状态"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-dev-launcher']![0]!))}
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
