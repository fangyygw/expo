import * as Brightness from 'expo-brightness';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { checkLevel } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '收到包含 0–1 亮度的事件，超时或离开时退订。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const cancel = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancel.current?.(), []);
  function waitForBrightness() {
    return new Promise<number>((resolve, reject) => {
      const finish = () => {
        clearTimeout(timer);
        subscription.remove();
        cancel.current = undefined;
      };
      const subscription = Brightness.addBrightnessListener(({ brightness }) => {
        finish();
        resolve(brightness);
      });
      const timer = setTimeout(() => {
        finish();
        reject(new Error('未收到亮度事件。'));
      }, 15000);
      cancel.current = () => {
        finish();
        reject(new CaseConditionError('已结束订阅。'));
      };
    });
  }
  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `该 API（addBrightnessListener）为 iOS 平台特有（@platform ios），当前平台（${Platform.OS}）不适用。如需获取亮度变化，请按需调用 getBrightnessAsync() 或 getSystemBrightnessAsync()。`
      );
    }
    const value = await waitForBrightness();
    checkLevel(value);
    return '收到亮度事件：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS 真机可接收实时事件；Android / HarmonyOS 不发送该事件。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 在 iOS 点击「订阅并等待亮度事件」。'}</Text>
          <Text style={styles.text}>
            {'2. 在 15 秒内打开系统控制中心改变亮度，返回后查看 Result。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 收到亮度事件并显示 0 到 1 的数值，确认后结束订阅。'}</Text>
          <Text style={styles.text}>{'• Android / HarmonyOS 显示平台条件不满足，不等待事件。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="订阅亮度变化">
        <ActionButton
          label="订阅并等待亮度事件"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
