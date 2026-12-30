import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette } from '../../ui';

const expected =
  'iOS 验证 @expo/ui/swift-ui 与 /modifiers 导出；Android 验证 @expo/ui/jetpack-compose 与 /modifiers 导出；HarmonyOS / Web 回报「条件不满足」并提示替代入口。';

export default function PlatformOnlySubpathsCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'ios') {
      const swiftUI = require('@expo/ui/swift-ui') as Record<string, unknown>;
      const modifiers = require('@expo/ui/swift-ui/modifiers') as Record<string, unknown>;
      const swiftKeys = Object.keys(swiftUI);
      const modifierKeys = Object.keys(modifiers);
      if (swiftKeys.length === 0 || modifierKeys.length === 0) {
        throw new Error('iOS SwiftUI 子入口导出为空。');
      }
      return `iOS 平台验证通过：@expo/ui/swift-ui（${swiftKeys.length} 项）、/modifiers（${modifierKeys.length} 项）。`;
    }
    if (Platform.OS === 'android') {
      const compose = require('@expo/ui/jetpack-compose') as Record<string, unknown>;
      const modifiers = require('@expo/ui/jetpack-compose/modifiers') as Record<string, unknown>;
      const composeKeys = Object.keys(compose);
      const modifierKeys = Object.keys(modifiers);
      if (composeKeys.length === 0 || modifierKeys.length === 0 || typeof compose.getMaterialColors !== 'function') {
        throw new Error('Android Jetpack Compose 子入口导出不完整。');
      }
      return `Android 平台验证通过：@expo/ui/jetpack-compose（${composeKeys.length} 项）、/modifiers（${modifierKeys.length} 项）。`;
    }
    throw new CaseConditionError(
      `@expo/ui/swift-ui（及 /modifiers）为 iOS SwiftUI 平台特有 API（@platform ios），@expo/ui/jetpack-compose（及 /modifiers）为 Android Jetpack Compose 平台特有 API（@platform android），当前平台（${Platform.OS}）不适用。跨平台业务请使用 @expo/ui 通用控件与 @expo/ui/community/* 兼容组件。`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在 iOS / Android / HarmonyOS 设备上运行示例应用。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「检查平台专属子入口」。'}</Text>
          <Text style={styles.text}>
            {'2. iOS / Android 上确认对应平台子入口导出正常；HarmonyOS 上确认 Result 显示「条件不满足」及推荐替代入口，无崩溃。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="平台限定子入口说明">
        <Note>
          {
            '• @expo/ui/swift-ui & @expo/ui/swift-ui/modifiers：仅 iOS（SwiftUI）\n• @expo/ui/jetpack-compose & @expo/ui/jetpack-compose/modifiers：仅 Android（Jetpack Compose）\n• @expo/ui/ark-ui & @expo/ui/ark-ui/modifiers：仅 HarmonyOS（ArkUI，见下方 F-05 ~ F-13 分组）\n• 跨平台通用推荐：@expo/ui 与 @expo/ui/community/*'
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
