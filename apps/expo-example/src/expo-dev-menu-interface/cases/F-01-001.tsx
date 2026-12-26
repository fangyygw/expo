import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected = '保留不同的菜单项名称并拒绝重复名称；未集成原生契约探针的平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'该包仅提供原生宿主接口（无公开 JS API）。HarmonyOS 通过内置 ExpoExampleContracts 原生探针验证契约；未集成该原生探针的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证菜单项校验契约」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result，确认合法项保留且重复名称被拒绝。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="校验菜单项去重与非空约束">
        <ActionButton
          label="验证菜单项校验契约"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-dev-menu-interface']![0]!))}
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
