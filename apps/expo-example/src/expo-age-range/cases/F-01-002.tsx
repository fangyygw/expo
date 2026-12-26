import * as AgeRange from 'expo-age-range';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '返回包含 lowerBound / upperBound（number 或 null）的 AgeRangeResponse 对象；未登录账号或系统服务拒绝时显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let response: AgeRange.AgeRangeResponse;
    try {
      response = await AgeRange.requestAgeRangeAsync({
        threshold1: 13,
        threshold2: 16,
        threshold3: 18,
      });
    } catch (error) {
      throw new CaseConditionError(
        `当前设备（${Platform.OS}）暂无法返回年龄区间（可能需登录系统账号或受地区/系统限制）：${error instanceof Error ? error.message : String(error)}`
      );
    }
    assertResult(response !== null && typeof response === 'object', '未返回对象。');
    assertResult(
      response.lowerBound === null ||
        response.lowerBound === undefined ||
        typeof response.lowerBound === 'number',
      'lowerBound 类型异常。'
    );
    assertResult(
      response.upperBound === null ||
        response.upperBound === undefined ||
        typeof response.upperBound === 'number',
      'upperBound 类型异常。'
    );
    return JSON.stringify(response, null, 2);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；若设备未开启未成年人模式或未登录系统账号，可能返回空边界或提示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「请求用户年龄区间」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 lowerBound、upperBound 与声明字段。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求用户年龄区间">
        <ActionButton
          label="请求用户年龄区间"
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
