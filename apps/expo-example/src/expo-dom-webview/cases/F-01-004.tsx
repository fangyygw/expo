import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette } from '../../ui';

const expected =
  'HarmonyOS 平台抛出条件不满足，明确说明以下属性为 iOS / Android 特有，跨平台业务应使用通用属性。';

const PLATFORM_ONLY_PROPS = [
  'iOS 特有：bounces、decelerationRate、scrollEnabled、pagingEnabled、hideKeyboardAccessoryView',
  'iOS 特有：allowsInlineMediaPlayback、allowsPictureInPictureMediaPlayback、allowsAirPlayForMediaPlayback',
  'iOS 特有：automaticallyAdjustContentInsets、automaticallyAdjustsScrollIndicatorInsets、contentInset、directionalLockEnabled、onContentProcessDidTerminate',
  'Android 特有：nestedScrollEnabled（onRenderProcessGone 在 HarmonyOS 上已映射到 onRenderExited）',
];

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      throw new CaseConditionError(
        'bounces / hideKeyboardAccessoryView / allowsInlineMediaPlayback / onContentProcessDidTerminate / nestedScrollEnabled 等属性为 iOS 或 Android 平台特有（@platform ios / @platform android），HarmonyOS 不适用。请使用通用属性 source、onMessage、injectedJavaScript、injectedJavaScriptObject、showsHorizontalScrollIndicator / showsVerticalScrollIndicator 与 DomWebViewRef 方法。'
      );
    }
    return `当前平台为 ${Platform.OS}，可在对应平台验证平台专属属性。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在 HarmonyOS 设备上运行示例应用。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查平台限定属性」。'}</Text>
          <Text style={styles.text}>{'2. 确认 Result 显示「条件不满足」及清晰说明，无崩溃。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'iOS / Android 特有属性清单'}>
        <Note>{PLATFORM_ONLY_PROPS.join('\n')}</Note>
        <ActionButton
          label={'检查平台限定属性'}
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
