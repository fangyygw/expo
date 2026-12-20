import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '运营商为非空字符串，无 SIM 卡或无法获取时安全返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('该 API（getCarrierNameAsync）在当前平台固定返回 null，不适用。');
    }
    const value = await API.getCarrierNameAsync();
    assertResult(value === null || (typeof value === 'string' && value.trim().length > 0), '运营商字段格式不符。');
    return value === null
      ? 'getCarrierNameAsync() → null（当前无可用 SIM 或运营商信息）'
      : `getCarrierNameAsync() → "${value}"`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用鸿蒙或 Android 设备。有卡场景需插入已激活 SIM 卡；无卡或未就绪场景可验证安全返回 null 不崩溃。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取运营商名称」，在 Result 中查看返回的运营商名称。'}</Text>
          <Text style={styles.text}>{'2. 无 SIM 卡设备可直接点击验证不会抛错，且返回 null。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取运营商名称">
        <ActionButton
          label="读取运营商名称"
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
