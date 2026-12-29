import { StyleSheet, Text, View } from 'react-native';
import { CalendarIdentifier, Weekday, getCalendars } from 'expo-localization';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '至少返回一条偏好，日历标识合法或为 null，时区非空，小时制与设备相符，每周首日符合 Weekday（1–7）或为 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const rows = getCalendars();
    const item = rows[0];
    assertResult(item, '设备返回空列表');
    const validCalendars = Object.values(CalendarIdentifier) as string[];
    const validWeekdays = Object.values(Weekday).filter(
      (v): v is Weekday => typeof v === 'number'
    );
    assertResult(
      (item.calendar === null || validCalendars.includes(item.calendar)) &&
        typeof item.timeZone === 'string' &&
        item.timeZone.length > 0 &&
        typeof item.uses24hourClock === 'boolean' &&
        (item.firstWeekday === null || validWeekdays.includes(item.firstWeekday)),
      '日历标识、时区、小时制或首日无效'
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
          <Text style={styles.text}>{'使用真机当前设置，直接执行即可。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取日历偏好」。'}</Text>
          <Text style={styles.text}>{'2. 对照系统设置核对 Result 中的日历偏好。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'日历偏好'}>
        <ActionButton
          label={'读取日历偏好'}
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
