import * as LogBoxUtils from '@expo/log-box/utils';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'parseWebBuildErrors 正确覆盖 TransformError、模块解析错误（resolution）与通用静态错误（static）三条分支。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const projectRoot = '/project';

    const transformError = Object.assign(new Error('Unexpected token'), {
      type: 'TransformError',
      filename: 'src/App.tsx',
      lineNumber: 12,
      column: 4,
    });
    const parsedTransform = LogBoxUtils.parseWebBuildErrors({
      error: transformError,
      projectRoot,
      parseErrorStack: () => [],
    });
    assertResult(parsedTransform.level === 'static', `TransformError level 异常：${parsedTransform.level}`);
    assertResult(parsedTransform.stack.length === 1, 'TransformError 应生成 1 条栈帧。');
    const transformFrame = parsedTransform.stack[0];
    assertResult(transformFrame !== undefined, 'TransformError 栈帧为空。');
    assertResult(
      transformFrame.file === '/project/src/App.tsx',
      `TransformError 文件路径不符：${transformFrame.file}`
    );
    assertResult(
      transformFrame.lineNumber === 12 && transformFrame.column === 4,
      'TransformError 行列号不符。'
    );
    assertResult(
      transformFrame.methodName === '<unknown>',
      `TransformError methodName 不符：${transformFrame.methodName}`
    );

    const resolutionError = Object.assign(new Error('Unable to resolve module'), {
      originModulePath: '/project/src/index.tsx',
      targetModuleName: './missing',
      cause: new Error('ENOENT'),
    });
    const parsedResolution = LogBoxUtils.parseWebBuildErrors({
      error: resolutionError,
      projectRoot,
      parseErrorStack: () => [],
    });
    assertResult(
      parsedResolution.level === 'resolution',
      `Resolution 错误 level 异常：${parsedResolution.level}`
    );
    assertResult(
      parsedResolution.message.content === 'Unable to resolve module ./missing',
      `Resolution 错误文案不符：${parsedResolution.message.content}`
    );
    assertResult(
      parsedResolution.category === '/project/src/index.tsx-1-1',
      `Resolution 错误分类不符：${parsedResolution.category}`
    );
    assertResult(parsedResolution.stack.length === 0, 'Resolution 错误栈应为空数组。');

    const genericError = new Error('Bundler failed');
    let spyProjectRoot = '';
    let spyStack: string | undefined;
    const parsedGeneric = LogBoxUtils.parseWebBuildErrors({
      error: genericError,
      projectRoot,
      parseErrorStack: (rootArg, stackArg) => {
        spyProjectRoot = rootArg;
        spyStack = stackArg;
        return [
          {
            file: '/project/src/boot.ts',
            methodName: 'boot',
            lineNumber: 7,
            column: 2,
          },
        ];
      },
    });
    assertResult(spyProjectRoot === projectRoot, 'parseErrorStack 未收到正确的 projectRoot。');
    assertResult(spyStack === genericError.stack, 'parseErrorStack 未收到原始 error.stack。');
    assertResult(parsedGeneric.level === 'static', `通用错误 level 异常：${parsedGeneric.level}`);
    assertResult(parsedGeneric.category === 'static', `通用错误分类不符：${parsedGeneric.category}`);
    const genericFrame = parsedGeneric.stack[0];
    assertResult(
      parsedGeneric.stack.length === 1 && genericFrame !== undefined && genericFrame.methodName === 'boot',
      '通用错误栈帧解析结果不符。'
    );

    return [
      `transform=ok (${transformFrame.file}:${transformFrame.lineNumber}:${transformFrame.column})`,
      `resolution=ok (${parsedResolution.category})`,
      `static=ok (frame=${genericFrame.methodName})`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，使用内置构造错误对象。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 parseWebBuildErrors 三条分支」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 TransformError、resolution 与 static 断言结论。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="验证 parseWebBuildErrors 错误解析分支">
        <ActionButton
          label="验证 parseWebBuildErrors 三条分支"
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
