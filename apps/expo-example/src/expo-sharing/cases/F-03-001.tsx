import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';

const spec = scenarios['expo-sharing']![0]!;

export default function TestCase() {
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用已安装 Demo 的真机。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询分享服务」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result 中布尔值，和「检查系统分享服务」用例的结果比较。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回有效布尔值，两次查询在环境未变时应一致。'}</Text>
          <Text style={styles.text}>{'• 检查本身不发送文件。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="系统分享服务">
        <ActionButton
          label="查询分享服务"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(spec))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={spec.expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
