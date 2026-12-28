import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';

const spec = scenarios['expo-image-picker']![1]!;

export default function TestCase() {
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 iOS / Android / HarmonyOS 真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询相册权限」，查看 Result。'}</Text>
          <Text style={styles.text}>
            {'2. 对照返回里的 status、granted 和 canAskAgain，检查是否相互矛盾。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• status 与 granted 一致，canAskAgain 是布尔值。'}</Text>
          <Text style={styles.text}>{'• 此步骤只查询权限，不打开文件选择器。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="相册授权查询">
        <ActionButton
          label="查询相册权限"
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
