import { StyleSheet, Text, View } from 'react-native';
import { getLocales } from 'expo-localization';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '至少返回一个有效语言标签，首选语言与设备相符，文字方向为 ltr 或 rtl，度量衡与温度单位取值合法。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const rows = getLocales();
    const item = rows[0];
    assertResult(item, '设备返回空列表');
    const label = item.languageTag;
    assertResult(
      typeof label === 'string' && label.length > 0 && ['ltr', 'rtl'].includes(item.textDirection),
      '语言标签或文字方向缺失'
    );
    assertResult(
      item.measurementSystem === null ||
        ['metric', 'us', 'uk'].includes(item.measurementSystem),
      '度量衡取值无效'
    );
    assertResult(
      item.temperatureUnit === null ||
        ['celsius', 'fahrenheit'].includes(item.temperatureUnit),
      '温度单位取值无效'
    );
    return (
      '首选语言：' +
      label +
      '\n地区：' +
      (item.regionCode ?? '系统未提供') +
      '\n货币：' +
      (item.currencyCode ? item.currencyCode + ' ' + (item.currencySymbol ?? '') : '系统未提供') +
      '\n分隔符：小数 ' +
      (item.decimalSeparator ?? '无') +
      ' / 千分 ' +
      (item.digitGroupingSeparator ?? '无') +
      '\n度量衡：' +
      (item.measurementSystem ?? '系统未提供') +
      '\n温度单位：' +
      (item.temperatureUnit ?? '系统未提供') +
      '\n文字方向：' +
      item.textDirection +
      '\n列表：' +
      rows.map((row) => row.languageTag).join(', ')
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机当前设置，直接执行即可。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取语言地区」。'}</Text>
          <Text style={styles.text}>{'2. 对照系统设置核对 Result 中的语言地区。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'语言地区'}>
        <ActionButton
          label={'读取语言地区'}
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
