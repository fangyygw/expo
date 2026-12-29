import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-sms';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '非法收件人（null）抛出 TypeError；短信面板能准确预填单号码或国际号+多收件人数组及正文（保留 +86、中文、&、%），取消并返回本页后才 resolve cancelled 或 unknown。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [multiMode, setMultiMode] = useState(false);

  async function verify() {
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError('当前设备未安装或不支持短信服务。');
    }

    let invalidRejected = false;
    try {
      await API.sendSMSAsync([null as unknown as string], 'invalid');
    } catch (error) {
      invalidRejected = error instanceof TypeError;
    }
    assertResult(invalidRejected, '传入 null 收件人未按上游预期抛出 TypeError。');

    const recipients: string | string[] = multiMode
      ? ['+8613800138000', '2025550101']
      : '2025550100';
    const body = multiMode ? 'Expo SMS 测试 & 100%' : 'Expo SMS Demo';
    const startAt = Date.now();
    const result = await API.sendSMSAsync(recipients, body);
    const elapsedMs = Date.now() - startAt;

    assertResult(
      result.result === 'cancelled' || result.result === 'unknown',
      `本用例只验证草稿和取消，实际返回：${result.result}`
    );

    return [
      '1. 非法收件人校验：[null] 正确抛出 TypeError',
      `2. 模式：${multiMode ? '国际号 + 多收件人数组' : '单号码字符串'}`,
      `3. 收件人：${JSON.stringify(recipients)}，正文：${body}`,
      `4. 返回本页后结算：${JSON.stringify(result)}（耗时 ${elapsedMs}ms）`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用支持短信应用的测试设备（iOS / Android / HarmonyOS 三端通用），接收方为保留或测试号码。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 先在默认单号码模式点击「打开固定样本短信草稿」，核对收件人为 2025550100、正文为 Expo SMS Demo，取消并返回本页。'}
          </Text>
          <Text style={styles.text}>
            {'2. 切换为「国际号 + 多收件人数组」再次点击，核对收件人包含 +8613800138000 与 2025550101（无 %2B 乱码）、正文完整显示「Expo SMS 测试 & 100%」，取消并返回本页后人工审核。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开固定样本短信草稿">
        <View style={styles.actions}>
          <ActionButton
            label={
              multiMode
                ? '当前：国际号+多收件人数组（切回单号码）'
                : '当前：单号码（切换为国际号+多收件人数组）'
            }
            disabled={state.phase === 'running'}
            onPress={() => setMultiMode((v) => !v)}
          />
          <ActionButton
            label="打开固定样本短信草稿"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
        </View>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  actions: { gap: 8 },
});
