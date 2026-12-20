import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回 CellularGeneration 的成员（UNKNOWN/2G/3G/4G/5G）。无 SIM 或无网络时允许 UNKNOWN。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const generation = await API.getCellularGenerationAsync();
    const name = API.CellularGeneration[generation];
    assertResult(typeof name === 'string', '移动网络类型不属于 CellularGeneration。');
    return `getCellularGenerationAsync() → ${name}（枚举值 ${generation}）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用支持蜂窝网络的真机。对照测试时可先关闭 Wi-Fi 并确认移动数据已开启；无 SIM 卡或飞行模式下也可直接验证安全降级。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取移动网络制式」，查看 Result 返回的网络制式与枚举值。'}</Text>
          <Text style={styles.text}>{'2. 可在系统快捷面板开启飞行模式后再次点击复读，测完恢复网络设置。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
          <Text style={styles.text}>{'• 有蜂窝信号时返回 CELLULAR_2G / 3G / 4G / 5G；无 SIM 或飞行模式不崩溃，返回 UNKNOWN（0）。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取移动网络制式">
        <ActionButton
          label="读取移动网络制式"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
