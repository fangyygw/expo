import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import {
  P,
  B,
  I,
  S,
  Del,
  Mark,
  Span,
  Time,
  Code,
  Pre,
  Q,
  BlockQuote,
  BR,
  HR,
} from '@expo/html-elements';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '两种删除线、强调、引述、分隔线与等宽代码块可辨认，引语切换时其余内容保留。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [variant, setVariant] = useState(false);

  async function verify() {
    assertResult(
      [P, B, I, S, Del, Mark, Span, Time, Code, Pre, Q, BlockQuote, BR, HR].every(
        (component) => typeof component === 'function'
      ),
      '内联文本 / 引述 / 分隔组件存在未导出的项'
    );
    const next = !variant;
    setVariant(next);
    return next
      ? '前置断言通过（14 个内联与块级组件导出正常）；引语已切为「第二段引语」，请目检删除线、黄底 Mark、等宽 Code/Pre 与 HR 分隔线。'
      : '前置断言通过（14 个内联与块级组件导出正常）；引语已切回「第一段引语」，请目检预览。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 Demo 内置排版样本，无需联网。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「切换引述内容」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对日期从换行后开始，代码块保留换行；核对引语从第一段切到第二段。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'内联样式、引述与分隔'}>
        <DataRow label="当前样本" value={variant ? '第二组' : '初始组'} />
        <P>
          <B>粗体 B</B> · <I>斜体 I</I> · <S>旧内容</S> · <Del>已删除</Del> · <Mark>强调</Mark>
          <BR />
          <Span>下一行：</Span>
          <Time dateTime="2026-12-16">2026-12-16</Time>
        </P>
        <P>
          <Code>const value = 57;</Code> <Q>{variant ? '第二段引语' : '第一段引语'}</Q>
        </P>
        <HR />
        <BlockQuote>
          <P>块引用</P>
        </BlockQuote>
        <Pre>{'第一行\n  缩进代码'}</Pre>
        <ActionButton
          label={'切换引述内容'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
