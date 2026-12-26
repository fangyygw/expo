import { Host, Picker } from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const durations = [10, 20, 30, 45, 60];
const appearances = ['wheel', 'menu'] as const;
const expected = '按顺序收到滚轮 30、菜单 45 和恢复后的菜单 20。禁用期间没有值变更回调。';
type Change = { appearance: (typeof appearances)[number]; value: number };

export default function PickerSynchronizationCase() {
  const [value, setValue] = useState(20);
  const [enabled, setEnabled] = useState(true);
  const [changes, setChanges] = useState<Change[]>([]);
  const [disabledFrom, setDisabledFrom] = useState<number | null>(null);
  const [disabledUntil, setDisabledUntil] = useState<number | null>(null);
  const { state, run } = useCaseResult();
  const [showResult, setShowResult] = useState(false);

  function toggleEnabled() {
    setShowResult(false);
    if (enabled) {
      setDisabledFrom(changes.length);
      setDisabledUntil(null);
    } else {
      setDisabledUntil(changes.length);
    }
    setEnabled(!enabled);
  }

  function verify() {
    if (disabledFrom === null || disabledUntil === null) {
      throw new CaseConditionError('请先完成选择、禁用尝试和重新启用。');
    }
    const first = changes.slice(0, disabledFrom);
    const wheel = first.findIndex((event) => event.appearance === 'wheel' && event.value === 30);
    const menu = first[disabledFrom - 1];
    const afterEnable = changes.slice(disabledUntil);
    assertResult(
      wheel >= 0 && wheel < disabledFrom - 1 && menu?.appearance === 'menu' && menu.value === 45,
      '禁用前没有按顺序收到滚轮 30、菜单 45。'
    );
    assertResult(disabledFrom === disabledUntil, '禁用期间仍收到了值变更回调。');
    assertResult(
      afterEnable.at(-1)?.appearance === 'menu' && value === 20,
      '重新启用后未收到菜单 20。'
    );
    return '滚轮：30 分钟\n菜单：45 分钟\n禁用期间：0 次变更\n重新启用：20 分钟';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            在真机上运行示例应用。滚轮与菜单各有 10、20、30、45、60 分钟五项，初始值为 20 分钟。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            1. 把滚轮停在「30 分钟」，确认菜单和「当前时长」同步到
            30，查看「最近变更」是否来自滚轮。
          </Text>
          <Text style={styles.text}>
            2. 打开菜单并选「45 分钟」，确认滚轮和「当前时长」同步到 45，「最近变更」来自菜单。
          </Text>
          <Text style={styles.text}>
            3. 点击「禁用选择」，记下「变更次数」，分别尝试滚动和打开菜单。确认值与计数保持不变。
          </Text>
          <Text style={styles.text}>
            4. 点击「启用选择」，再用菜单选回「20 分钟」，确认滚轮和回显恢复更新。
          </Text>
          <Text style={styles.text}>
            5. 点击「判定选择结果」，核对 Result 中的两种回调、禁用期间计数及最终值。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
          <Text style={styles.text}>
            • 滚轮滑经其他选项时可能收到多次回调，以停稳后的值和最近回调来源为准。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="切换时长并核对双向同步">
        {appearances.map((appearance) => (
          <Host key={appearance} matchContents style={{ width: '100%' }}>
            <Picker<number>
              testID={'picker-' + appearance}
              appearance={appearance}
              selectedValue={value}
              enabled={enabled}
              onValueChange={(next) => {
                if (enabled && next === value) return;
                setShowResult(false);
                setChanges((log) => [...log, { appearance, value: next }]);
                if (enabled) setValue(next);
              }}>
              {durations.map((minutes) => (
                <Picker.Item key={minutes} value={minutes} label={minutes + ' 分钟'} />
              ))}
            </Picker>
          </Host>
        ))}
        <ActionButton label={enabled ? '禁用选择' : '启用选择'} onPress={toggleEnabled} />
        <ActionButton
          label="判定选择结果"
          onPress={() => {
            setShowResult(true);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <DataRow label="当前时长" value={value + ' 分钟'} />
        <DataRow label="变更次数" value={String(changes.length)} />
        <DataRow
          label="最近变更"
          value={
            changes.length
              ? (changes.at(-1)?.appearance === 'wheel' ? '滚轮' : '菜单') +
                ' → ' +
                changes.at(-1)?.value +
                ' 分钟'
              : '暂无'
          }
        />
        <CaseResult expected={expected} state={showResult ? state : undefined} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
