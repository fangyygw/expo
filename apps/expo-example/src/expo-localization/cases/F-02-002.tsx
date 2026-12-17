import { StyleSheet, Text, View } from 'react-native';
import { useCalendars } from 'expo-localization';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '至少返回一条偏好，时区非空，小时制与设备相符，每周首日为 1–7 或 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const rows = useCalendars();

  async function verify() {
    const item = rows[0];
    assertResult(item, '设备返回空列表');
    assertResult(
      typeof item.timeZone === 'string' &&
        item.timeZone.length > 0 &&
        typeof item.uses24hourClock === 'boolean' &&
        (item.firstWeekday === null ||
          (Number.isInteger(item.firstWeekday) &&
            item.firstWeekday >= 1 &&
            item.firstWeekday <= 7)),
      '时区、小时制或首日无效'
    );
    return (
      '日历：' +
      (item.calendar ?? '系统未提供') +
      '\n时区：' +
      item.timeZone +
      '\n小时制：' +
      (item.uses24hourClock ? '24 小时' : '12 小时') +
      '\n每周首日：' +
      (item.firstWeekday ?? '系统未提供')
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
              '3. 在系统日期和时间设置中切换 12/24 小时制，再返回本页。等待几秒，核对实时值是否更新；再按同一按钮并恢复原设置。'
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
      <Panel eyebrow="交互测试" title={'日历偏好变化监听'}>
        <DataRow
          label="实时日历偏好"
          value={
            rows
              .map((row) => row.timeZone + ' · ' + (row.uses24hourClock ? '24 小时' : '12 小时'))
              .join(', ') || '暂无'
          }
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
