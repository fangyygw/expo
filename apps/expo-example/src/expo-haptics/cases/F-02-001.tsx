import { CaseResult, useCaseResult } from '@/src/registry';
import { selectionAsync } from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { runHapticsArgumentProbe } from '../probe';

export default function HapticsArgumentsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const argumentResult = await runHapticsArgumentProbe();
    const started = Date.now();
    const recoveryRet = await selectionAsync();
    const elapsedMs = Date.now() - started;
    assertResult(recoveryRet === undefined, `后续 selectionAsync 返回值异常：${String(recoveryRet)}`);

    return [
      '1. 非法参数校验全部命中 ERR_HAPTICS_INVALID_ARGUMENT：',
      argumentResult,
      `2. 异常恢复校验：后续 selectionAsync() 返回 undefined（耗时 ${elapsedMs}ms）`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载原生触感模块。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「检查错误码」。\n2. 代码会依次向 notificationAsync 与 impactAsync 传入非法字符串和 null。\n3. 校验错误码后自动调用一次 selectionAsync() 验证模块未进入异常状态。\n4. 查看 Result 面板自动判定结果。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            4 组非法输入均抛出错误码 ERR_HAPTICS_INVALID_ARGUMENT，随后 selectionAsync() 正常完成，Result 自动判定 PASS。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="非法参数">
        <ActionButton
          label="检查错误码"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected="4 组非法输入均返回 ERR_HAPTICS_INVALID_ARGUMENT，且后续 selectionAsync 正常完成。"
          state={state}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
