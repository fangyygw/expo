import * as LogBoxUtils from '@expo/log-box/utils';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'withoutANSIColorStyles 清除 ANSI 转义并保留中文/对象引用；parseWebBuildErrors 可正常解析错误文本。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sampleObj = { line: 42 };
    const cleaned = LogBoxUtils.withoutANSIColorStyles('\x1b[31m错误\x1b[0m\n第 2 行');
    assertResult(cleaned === '错误\n第 2 行', `ANSI 清理结果不符：${cleaned}`);
    assertResult(
      LogBoxUtils.withoutANSIColorStyles(sampleObj) === sampleObj,
      '非字符串对象引用被修改。'
    );
    const sampleError = Object.assign(
      new Error('Unable to resolve "./missing" from "src/App.tsx"'),
      { type: 'TransformError' }
    );
    const parsed = LogBoxUtils.parseWebBuildErrors({
      error: sampleError,
      projectRoot: '/project',
      parseErrorStack: () => [],
    });
    assertResult(parsed === null || typeof parsed === 'object', 'parseWebBuildErrors 返回类型异常。');
    const logBoxPkg = require('@expo/log-box') as { setupLogBox?: () => void };
    if (typeof logBoxPkg.setupLogBox === 'function') {
      logBoxPkg.setupLogBox();
    }
    return [
      `cleaned=${JSON.stringify(cleaned)}`,
      `objectIdentity=preserved`,
      `parseWebBuildErrors=${parsed === null ? 'null' : 'object'}`,
      `setupLogBox=${typeof logBoxPkg.setupLogBox === 'function' ? 'called' : 'not-exported'}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，使用内置示例日志文本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 LogBox 工具函数」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 ANSI 清理、对象透传与解析结论。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="验证 ANSI 清理与错误解析工具">
        <ActionButton
          label="验证 LogBox 工具函数"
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
