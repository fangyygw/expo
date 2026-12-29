import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isHarmony, withCalendar } from '../calendarFixtures';

const expected =
  'HarmonyOS 上 calendar.update({ color }) 持久化成功并回读 #1188ff，同时改名按系统限制拒绝（ERR_CALENDAR_UNSUPPORTED）；iOS/Android 上标题更新并回读新值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (isHarmony) {
      return withCalendar(async (calendar, title) => {
        const initialColor = calendar.color;
        await calendar.update({ color: '#1188ff' });
        const reread = await API.ExpoCalendar.get(calendar.id);
        assertResult(
          reread.color?.toLowerCase() === '#1188ff',
          `日历颜色未更新：期望 #1188ff，实际 ${String(reread.color)}`
        );

        let renameErrorCode = '';
        try {
          await calendar.update({ title: title + '-updated' });
        } catch (error) {
          renameErrorCode =
            error && typeof error === 'object' && 'code' in error
              ? String((error as { code?: unknown }).code)
              : String(error);
        }
        assertResult(
          renameErrorCode === 'ERR_CALENDAR_UNSUPPORTED',
          `预期 HarmonyOS 修改日历标题应拒绝并返回 ERR_CALENDAR_UNSUPPORTED，实际：${renameErrorCode || '未报错'}`
        );

        return `颜色更新回读通过：${initialColor || '-'} -> ${reread.color}；系统不支持日历改名，已按预期拒绝（${renameErrorCode}）`;
      }, '#ff5500');
    }

    return withCalendar(async (calendar, title) => {
      await calendar.update({ title: title + '-updated' });
      const reread = await API.ExpoCalendar.get(calendar.id);
      assertResult(reread.title === title + '-updated', '标题没有更新。');
      return `标题更新回读通过：${title} -> ${reread.title}`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          已授予日历读写权限。HarmonyOS CalendarKit 仅支持通过 setConfig 修改日历颜色，不提供修改已有日历账户名称的接口；测试结束自动删除临时日历。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「更新临时日历属性」。程序在 HarmonyOS 上调用 ExpoCalendar.update 更新颜色为 #1188ff 并原生回读，再校验改名抛出 ERR_CALENDAR_UNSUPPORTED；iOS / Android 上更新标题并回读。\n2. 在「执行结果」核对更新回读结果。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="更新临时日历属性">
        <ActionButton
          label="更新临时日历属性"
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
