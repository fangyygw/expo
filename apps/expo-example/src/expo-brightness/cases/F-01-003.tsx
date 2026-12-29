import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import * as Device from 'expo-device';
import { requireNear, withWindowBrightness } from '../brightnessChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '读回目标亮度，并恢复执行前的窗口状态。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS === 'ios' && !Device.isDevice) {
      throw new CaseConditionError(
        'iOS 模拟器无真实屏幕背光硬件（UIScreen.brightness 恒为固定值 0.5），请在真机验证窗口亮度调节。'
      );
    }
    const { previous, target, actual } = await withWindowBrightness(async (prev) => {
      const next = prev < 0.55 ? 0.7 : 0.4;
      await Brightness.setBrightnessAsync(next);
      const readback = await Brightness.getBrightnessAsync();
      requireNear(readback, next);
      await new Promise((resolve) => setTimeout(resolve, 1200));
      return { previous: prev, target: next, actual: readback };
    });
    const restored = await Brightness.getBrightnessAsync();
    const supportsFollow = ['android', 'harmony'].includes(String(Platform.OS));
    const following = supportsFollow ? await Brightness.isUsingSystemBrightnessAsync() : undefined;
    const followSuffix = following === undefined ? '' : `（跟随系统=${String(following)}）`;
    return `1) 原窗口亮度=${previous.toFixed(3)} → 2) 设定目标=${target.toFixed(3)} → 3) 读回=${actual.toFixed(3)} → 4) 已恢复=${restored.toFixed(3)}${followSuffix}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「临时调整窗口亮度」，立即观察屏幕的变化。'}</Text>
          <Text style={styles.text}>
            {'2. 等待约 1.2 秒，再查看 Result 里的原值、目标值和恢复提示。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 当前窗口亮度短暂升高或降低，读回值接近目标。'}</Text>
          <Text style={styles.text}>{'• 用例结束后恢复原先亮度或跟随系统设置。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="临时提高或降低窗口亮度">
        <ActionButton
          label="临时调整窗口亮度"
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
