import { CaseResult, useCaseResult } from '@/src/registry';
import { selectionAsync } from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { INVALID_ARGUMENT_CODES, runHapticsArgumentProbe } from '../probe';

const allowedCodesText = INVALID_ARGUMENT_CODES.join(' / ');

export default function HapticsArgumentsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const argumentResult = await runHapticsArgumentProbe();
    const started = Date.now();
    const recoveryRet = await selectionAsync();
    const elapsedMs = Date.now() - started;
    assertResult(recoveryRet === undefined, `后续 selectionAsync 返回值异常：${String(recoveryRet)}`);

    return [
      '1. 非法参数校验全部命中平台允许的错误码（实际 code 见下方 JSON）：',
      argumentResult,
      `2. 异常恢复校验：后续 selectionAsync() 返回 undefined（耗时 ${elapsedMs}ms）`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用已加载原生触感模块（支持 iOS / Android / HarmonyOS 三端运行）。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「检查错误码」。\n2. 代码会依次向 notificationAsync 与 impactAsync 传入非法字符串和 null。\n3. 校验返回的错误码属于各平台合法参数错误码集合并输出实际 code。\n4. 自动调用一次 selectionAsync() 验证模块未进入异常状态，查看 Result 判定结果。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            {`4 组非法输入均被 CodedError 拒绝且 code 属于 ${allowedCodesText}（HarmonyOS 为 ERR_HAPTICS_INVALID_ARGUMENT，Android 为 E_HAPTICS_INVALID_ARGUMENT / ERR_NULL_ARGUMENT，iOS 为 ERR_ARGUMENT_CAST / ERR_ENUM_CASTING），随后 selectionAsync() 正常完成，Result 自动判定 PASS。`}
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
          expected={`4 组非法输入均返回合法参数错误码（${allowedCodesText}），且后续 selectionAsync 正常完成。`}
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
