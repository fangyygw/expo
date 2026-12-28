import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected =
  '已注册原生 ExpoDevLauncher 模块的宿主调用 loadApp("not a valid url") 应拒绝且不发生跳转；未集成该原生模块的宿主显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'上游 SDK 57 expo-dev-launcher 不再导出 JS 入口，仅保留原生 ExpoDevLauncher.loadApp；可在 iOS / Android / HarmonyOS 三端运行。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证原生模块与非法地址拦截」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的原生报错码与拦截说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="原生模块注册与非法地址保护">
        <ActionButton
          label="验证原生模块与非法地址拦截"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-dev-launcher']![0]!))}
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
