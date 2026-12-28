import { StyleSheet, Text, View } from 'react-native';
import { NativeModule, registerWebModule } from 'expo';
import { Platform } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
class DemoWebModule extends NativeModule {
  readLabel() {
    return 'Expo Web';
  }
}
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '两次返回同一个对象，公开函数返回固定文本。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'web') {
      throw new CaseConditionError(
        `registerWebModule 仅用于 Web 平台注册 JS 模块；当前平台 ${String(Platform.OS)} 不适用，判定为条件不满足，请在 Web 版 Demo 执行。`
      );
    }
    const first = registerWebModule(DemoWebModule, 'ExpoExampleRuntimeWebAudit');
    const second = registerWebModule(DemoWebModule, 'ExpoExampleRuntimeWebAudit');
    const module = first as unknown as DemoWebModule;
    assertResult(
      first === second && module.readLabel() === 'Expo Web',
      'Web 模块注册或单例返回异常'
    );
    return '单例一致，readLabel()：' + module.readLabel();
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'Web 专用 API：仅在 Web 版 Demo 上执行，使用不与其他库重名的固定测试模块；Android / iOS / HarmonyOS 上直接显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「注册 Web 测试模块」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'注册 Web 测试模块'}>
        <ActionButton
          label={'注册 Web 测试模块'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
