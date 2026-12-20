import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette } from '../../ui';

const expected =
  '在 HarmonyOS 上明确回报「条件不满足」，说明 @expo/ui/swift-ui 为 iOS 特有、@expo/ui/jetpack-compose 为 Android 特有，并提示替代入口。';

export default function PlatformOnlySubpathsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      throw new CaseConditionError(
        '@expo/ui/swift-ui（及 /modifiers）为 iOS SwiftUI 平台特有 API（@platform ios），@expo/ui/jetpack-compose（及 /modifiers）为 Android Jetpack Compose 平台特有 API（@platform android），HarmonyOS 不适用。跨平台及鸿蒙业务请使用 @expo/ui 通用控件与 @expo/ui/community/* 兼容组件。'
      );
    }
    return `当前平台为 ${Platform.OS}，可使用对应平台专属子入口。`;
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
          <Text style={styles.text}>{'1. 点击「检查平台专属子入口」。'}</Text>
          <Text style={styles.text}>{'2. 确认 Result 显示「条件不满足」及推荐替代入口，无崩溃。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="平台限定子入口说明">
        <Note>
          {
            '• @expo/ui/swift-ui & @expo/ui/swift-ui/modifiers：仅 iOS（SwiftUI）\n• @expo/ui/jetpack-compose & @expo/ui/jetpack-compose/modifiers：仅 Android（Jetpack Compose）\n• HarmonyOS 推荐：@expo/ui（通用控件）与 @expo/ui/community/*'
          }
        </Note>
        <ActionButton
          label="检查平台专属子入口"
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
