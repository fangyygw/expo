import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回两位英文字母（如 cn、us），无 SIM 卡或无法获取时安全返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('该 API（getIsoCountryCodeAsync）在当前平台固定返回 null，不适用。');
    }
    const value = await API.getIsoCountryCodeAsync();
    assertResult(value === null || /^[a-z]{2}$/i.test(value), 'ISO 国家代码格式不符。');
    return value === null
      ? 'getIsoCountryCodeAsync() → null（当前无可用 SIM 或国家代码）'
      : `getIsoCountryCodeAsync() → "${value}"`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用鸿蒙或 Android 设备。有卡场景需插入已激活 SIM 卡；无卡设备可验证安全返回 null 不崩溃。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取运营商 ISO 国家代码」，在 Result 中核对字段格式。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取运营商 ISO 国家代码">
        <ActionButton
          label="读取运营商 ISO 国家代码"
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
