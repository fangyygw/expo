import * as LogBoxUtils from '@expo/log-box/utils';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'withoutANSIColorStyles 清除 ANSI 转义并保留中文、换行及非文本值/对象引用；setupLogBox 可导出并在原生端原样透传组件。';

function DummyComponent() {
  return null;
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sampleObj = { line: 42 };
    const multiColor = '\x1b[31m错误\x1b[0m\n\x1b[33m第 2 行\x1b[39m';
    const cleaned = LogBoxUtils.withoutANSIColorStyles(multiColor);
    assertResult(cleaned === '错误\n第 2 行', `ANSI 清理结果不符：${JSON.stringify(cleaned)}`);

    const plain = '普通日志文本';
    assertResult(LogBoxUtils.withoutANSIColorStyles(plain) === plain, '纯文本被意外修改。');
    assertResult(
      LogBoxUtils.withoutANSIColorStyles(sampleObj) === sampleObj,
      '非字符串对象引用被修改。'
    );
    assertResult(LogBoxUtils.withoutANSIColorStyles(null) === null, 'null 值未被原样透传。');
    assertResult(LogBoxUtils.withoutANSIColorStyles(123) === 123, '数字值未被原样透传。');

    // Use runtime require so TS does not pull upstream web-only ErrorToast.tsx (*.module.css).
    const logBoxLib = require('@expo/log-box/lib') as {
      setupLogBox?: (comp?: unknown) => unknown;
    };
    assertResult(typeof logBoxLib.setupLogBox === 'function', 'setupLogBox 未从 @expo/log-box/lib 导出。');
    const setupLogBox = logBoxLib.setupLogBox;
    let setupSummary = '';
    if (Platform.OS !== 'web') {
      const wrapped = setupLogBox(DummyComponent);
      assertResult(wrapped === DummyComponent, '原生端 setupLogBox 未原样透传组件引用。');
      setupSummary = 'native-passthrough';
    } else {
      const webResult = setupLogBox();
      assertResult(webResult === undefined || typeof webResult === 'function', 'Web 端 setupLogBox 返回异常。');
      setupSummary = `web-${typeof webResult}`;
    }

    return [
      `cleaned=${JSON.stringify(cleaned)}`,
      `plainPassthrough=ok`,
      `objectIdentity=preserved`,
      `nonStringPassthrough=null,number`,
      `setupLogBox=${setupSummary}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，使用内置示例日志文本与空组件。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 LogBox 工具与入口」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 ANSI 清理、非文本透传与 setupLogBox 断言结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="验证 ANSI 清理与 setupLogBox">
        <ActionButton
          label="验证 LogBox 工具与入口"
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
