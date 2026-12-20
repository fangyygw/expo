import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireCalendar } from '../calendarFixtures';

const expected = '返回可读的日历数组，所有日历记录均包含非空 id 与 title 字段。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireCalendar();
    const value = await API.getCalendars(API.EntityTypes.EVENT);
    assertResult(
      Array.isArray(value) && value.every((item) => Boolean(item.id)),
      '返回无效日历 ID。'
    );
    const sample = value
      .slice(0, 3)
      .map((item) => `${item.id}:${item.title || '(无标题)'}(${item.color || '-'})`)
      .join('；');
    return `事件日历数量 = ${value.length}${sample ? `；样例：${sample}` : ''}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限（可先在 F-02-001 申请）。本用例为只读查询，不写入数据。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取事件日历列表」。\n2. 在「执行结果」核对返回的日历总数及前几条样例的 ID/标题/颜色。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取事件日历列表">
        <ActionButton
          label="读取事件日历列表"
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
