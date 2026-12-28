import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';

const spec = scenarios['expo-image-picker']![0]!;

export default function TestCase() {
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用具备相机能力的真机。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「查询相机权限」，记录 status、granted 和 canAskAgain。'}
          </Text>
          <Text style={styles.text}>{'2. 核对 status=granted 时 granted 是否为 true。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Result 的授权字段一致，查询本身不请求授权。'}</Text>
          <Text style={styles.text}>{'• 设备未授权时应如实显示拒绝或未决定。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="拍照授权查询">
        <ActionButton
          label="查询相机权限"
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
