import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';

const spec = scenarios['expo-camera']![0]!;

export default function TestCase() {
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            isAvailableAsync 上游仅限 Web（HarmonyOS 额外适配），Android / iOS 预期显示「条件不满足」。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「查询相机是否可用」。</Text>
          <Text style={styles.text}>
            2. Web / HarmonyOS 核对布尔返回值；Android / iOS 核对显示「条件不满足」及说明。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {spec.expected}</Text>
          <Text style={styles.text}>• 查询不打开相机预览，也不主动请求新授权。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="相机硬件检测（Web / HarmonyOS）">
        <ActionButton
          label="查询相机是否可用"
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
