import { StyleSheet, Text, View } from 'react-native';
import { useLocales } from 'expo-localization';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '至少返回一个有效语言标签，首选语言与设备相符，文字方向为 ltr 或 rtl。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const rows = useLocales();

  async function verify() {
    const item = rows[0];
    assertResult(item, '设备返回空列表');
    const label = item.languageTag;
    assertResult(
      typeof label === 'string' && label.length > 0 && ['ltr', 'rtl'].includes(item.textDirection),
      '语言标签或文字方向缺失'
    );
    return (
      '首选语言：' +
      label +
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
          <Text style={styles.text}>
            {'使用真机，进入页面后先记下当前值。变更系统设置前可记下原设置。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对当前 Hook 值」。'}</Text>
          <Text style={styles.text}>{'2. 确认按钮判定的值和页面上显示的实时值相同。'}</Text>
          <Text style={styles.text}>
            {
              '3. 在系统设置中切换首选语言，再返回本页。等待几秒，核对实时值是否更新；再按同一按钮并恢复原设置。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
          <Text style={styles.text}>
            {'• 系统设置变化后，页面保持打开时实时值应更新；单次按钮通过表示当前 Hook 值有效。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'语言地区变化监听'}>
        <DataRow
          label="实时语言地区"
          value={rows.map((row) => row.languageTag).join(', ') || '暂无'}
        />
        <ActionButton
          label={'核对当前 Hook 值'}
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
