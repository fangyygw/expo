import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import * as Haptics from 'expo-haptics';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const EXPECTED_ANDROID_HAPTICS: readonly [string, Haptics.AndroidHaptics][] = [
  ['Confirm', Haptics.AndroidHaptics.Confirm],
  ['Reject', Haptics.AndroidHaptics.Reject],
  ['Gesture_Start', Haptics.AndroidHaptics.Gesture_Start],
  ['Gesture_End', Haptics.AndroidHaptics.Gesture_End],
  ['Toggle_On', Haptics.AndroidHaptics.Toggle_On],
  ['Toggle_Off', Haptics.AndroidHaptics.Toggle_Off],
  ['Clock_Tick', Haptics.AndroidHaptics.Clock_Tick],
  ['Context_Click', Haptics.AndroidHaptics.Context_Click],
  ['Drag_Start', Haptics.AndroidHaptics.Drag_Start],
  ['Keyboard_Tap', Haptics.AndroidHaptics.Keyboard_Tap],
  ['Keyboard_Press', Haptics.AndroidHaptics.Keyboard_Press],
  ['Keyboard_Release', Haptics.AndroidHaptics.Keyboard_Release],
  ['Long_Press', Haptics.AndroidHaptics.Long_Press],
  ['Virtual_Key', Haptics.AndroidHaptics.Virtual_Key],
  ['Virtual_Key_Release', Haptics.AndroidHaptics.Virtual_Key_Release],
  ['No_Haptics', Haptics.AndroidHaptics.No_Haptics],
  ['Segment_Tick', Haptics.AndroidHaptics.Segment_Tick],
  ['Segment_Frequent_Tick', Haptics.AndroidHaptics.Segment_Frequent_Tick],
  ['Text_Handle_Move', Haptics.AndroidHaptics.Text_Handle_Move],
];

type AndroidPreset = {
  label: string;
  type: Haptics.AndroidHaptics;
  detail: string;
};

const ANDROID_PRESETS: readonly AndroidPreset[] = [
  {
    label: 'Confirm',
    type: Haptics.AndroidHaptics.Confirm,
    detail: '确认操作成功完成时触发的触感效果。',
  },
  {
    label: 'Reject',
    type: Haptics.AndroidHaptics.Reject,
    detail: '拒绝或操作失败时触发的触感效果。',
  },
  {
    label: 'Clock_Tick',
    type: Haptics.AndroidHaptics.Clock_Tick,
    detail: '时钟刻度般的短促轻点触感。',
  },
  {
    label: 'Long_Press',
    type: Haptics.AndroidHaptics.Long_Press,
    detail: '长按触发操作时的明显触感。',
  },
  {
    label: 'No_Haptics',
    type: Haptics.AndroidHaptics.No_Haptics,
    detail: '不产生任何振动反馈。',
  },
];

const expected =
  'Android 平台校验全部 19 项 AndroidHaptics 枚举并可交互触发预设触感（体感人工审核）；当前平台若非 Android（如 iOS、HarmonyOS 或 Web）则进入「条件不满足」。';

function assertAndroidHapticsEnum(): void {
  const values = Object.values(Haptics.AndroidHaptics);
  assertResult(
    values.length === EXPECTED_ANDROID_HAPTICS.length,
    `AndroidHaptics 枚举数量应为 ${EXPECTED_ANDROID_HAPTICS.length}，实际为 ${values.length}。`
  );
  for (const [name, value] of EXPECTED_ANDROID_HAPTICS) {
    assertResult(
      typeof value === 'string' && value.length > 0 && values.includes(value),
      `AndroidHaptics 缺少枚举项 ${name}（实际值：${String(value)}）。`
    );
  }
}

export default function AndroidHapticsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `performAndroidHapticsAsync 为 Android 平台特有 API（@platform android），当前平台（${String(Platform.OS)}）不适用；跨平台触感反馈请改用 impactAsync / notificationAsync / selectionAsync。`
      );
    }

    assertAndroidHapticsEnum();

    const noHapticsRet = await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.No_Haptics);
    assertResult(noHapticsRet === undefined, `No_Haptics 返回值异常：${String(noHapticsRet)}`);

    const started = Date.now();
    const confirmRet = await Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
    const elapsedMs = Date.now() - started;
    assertResult(confirmRet === undefined, `Confirm 返回值异常：${String(confirmRet)}`);

    return [
      `1. AndroidHaptics 全部 ${EXPECTED_ANDROID_HAPTICS.length} 项枚举值核对通过`,
      '2. performAndroidHapticsAsync(No_Haptics) 返回 undefined（无振动）',
      `3. performAndroidHapticsAsync(Confirm) 返回 undefined（耗时 ${elapsedMs}ms）`,
      '4. 体感核对：确认 Confirm 产生明显触感，或逐项点击上方预设按钮对比手感。',
    ].join('\n');
  }

  async function triggerPreset(preset: AndroidPreset) {
    assertAndroidHapticsEnum();
    const started = Date.now();
    const ret = await Haptics.performAndroidHapticsAsync(preset.type);
    const elapsedMs = Date.now() - started;
    assertResult(ret === undefined, `${preset.label} 返回值异常：${String(ret)}`);

    return [
      `1. AndroidHaptics 全部 ${EXPECTED_ANDROID_HAPTICS.length} 项枚举值核对通过`,
      `2. performAndroidHapticsAsync(${preset.label}) 返回 undefined（耗时 ${elapsedMs}ms）`,
      `3. 体感核对：${preset.detail}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            仅 Android 平台支持该 API（@platform android），在 Android 上需使用开启了系统触感反馈的真机；在非 Android 平台（如 iOS、HarmonyOS、Web）上不适用。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {Platform.OS === 'android'
              ? '1. 手持 Android 真机，先点击「检查 Android 触感反馈」校验全部 19 项枚举及默认调用。\n2. 依次点击 Confirm、Reject、Clock_Tick、Long_Press、No_Haptics 预设按钮。\n3. 感受各预设之间的触感差异（No_Haptics 应无振动），核对 Result 进入「待人工审核」后确认结果。'
              : '1. 点击下方「检查 Android 触感反馈」按钮。\n2. 观察 Result 面板状态是否进入「条件不满足」并正确显示当前平台名称。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Android 触感反馈">
        <ActionRow>
          <ActionButton
            label="检查 Android 触感反馈"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          {Platform.OS === 'android'
            ? ANDROID_PRESETS.map(preset => (
                <ActionButton
                  key={preset.label}
                  label={preset.label}
                  disabled={state.phase === 'running'}
                  onPress={() => void run(() => triggerPreset(preset))}
                />
              ))
            : null}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected={expected}
          state={state}
          manual={Platform.OS === 'android'}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
