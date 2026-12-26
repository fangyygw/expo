import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

type PickerMode = 'date' | 'time' | 'datetime';
const MIN_DATE = new Date(2026, 0, 1, 0, 0);
const MAX_DATE = new Date(2026, 11, 31, 23, 59);
const expected =
  'DateTimePicker 支持 date / time / datetime 三种模式、minimumDate/maximumDate 范围约束、is24Hour 以及 inline / dialog 呈现方式。';

function formatDateTime(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${h}:${min}`;
}

export default function CommunityDateTimePickerCase() {
  const { state, run } = useCaseResult();
  const [mode, setMode] = useState<PickerMode>('datetime');
  const [presentation, setPresentation] = useState<'inline' | 'dialog'>('inline');
  const [is24Hour, setIs24Hour] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [value, setValue] = useState(() => new Date(2026, 5, 15, 14, 30));
  const [dismissCount, setDismissCount] = useState(0);

  async function verify() {
    assertResult(typeof DateTimePicker === 'function', '@expo/ui/community/datetime-picker 未导出');
    assertResult(
      value.getTime() >= MIN_DATE.getTime() && value.getTime() <= MAX_DATE.getTime(),
      `当前值越出边界：${formatDateTime(value)}`
    );
    return `mode=${mode} · presentation=${presentation} · is24Hour=${String(is24Hour)}\nvalue=${formatDateTime(value)} · dismissCount=${dismissCount}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 依次切换 date / time / datetime 模式与 12/24 小时制，滚动或修改时间确认回显更新且受 2026-01-01 ~ 2026-12-31 约束。'}
          </Text>
          <Text style={styles.text}>
            {'2. 切换至 dialog 模式并点击「打开日期时间弹窗」，分别验证「确定」与「取消」（iOS 上原生为 inline 呈现）。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="DateTimePicker 多模式与弹窗">
        <ActionRow>
          {(['date', 'time', 'datetime'] as PickerMode[]).map((item) => (
            <ActionButton
              key={item}
              label={item}
              tone={mode === item ? 'primary' : 'secondary'}
              onPress={() => setMode(item)}
            />
          ))}
        </ActionRow>
        <ActionRow>
          <ActionButton
            label={presentation === 'inline' ? '切至 dialog 模式' : '切回 inline 模式'}
            tone="secondary"
            onPress={() => {
              setShowDialog(false);
              setPresentation((p) => (p === 'inline' ? 'dialog' : 'inline'));
            }}
          />
          <ActionButton
            label={is24Hour ? '24 小时制' : '12 小时制'}
            tone="secondary"
            onPress={() => setIs24Hour((v) => !v)}
          />
        </ActionRow>
        {presentation === 'inline' ? (
          <DateTimePicker
            value={value}
            mode={mode}
            presentation="inline"
            minimumDate={MIN_DATE}
            maximumDate={MAX_DATE}
            is24Hour={is24Hour}
            onValueChange={(_event, selected) => {
              if (selected) setValue(selected);
            }}
          />
        ) : (
          <ActionButton
            label="打开日期时间弹窗"
            onPress={() => setShowDialog(true)}
          />
        )}
        {presentation === 'dialog' && showDialog && (
          <DateTimePicker
            value={value}
            mode={mode}
            presentation="dialog"
            minimumDate={MIN_DATE}
            maximumDate={MAX_DATE}
            is24Hour={is24Hour}
            positiveButton={{ label: '确定' }}
            negativeButton={{ label: '取消' }}
            onValueChange={(_event, selected) => {
              setShowDialog(false);
              if (selected) setValue(selected);
            }}
            onDismiss={() => {
              setShowDialog(false);
              setDismissCount((c) => c + 1);
            }}
          />
        )}
        <DataRow label="当前值" value={formatDateTime(value)} />
        <DataRow label="弹窗取消次数" value={String(dismissCount)} />
        <ActionButton
          label="记录 DateTimePicker 状态"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
