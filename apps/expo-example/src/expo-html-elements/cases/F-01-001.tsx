import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { H1, P, Strong, EM, UL, LI } from '@expo/html-elements';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '标题、粗体、斜体和两条列表可见；切换时只有标题和第二项内容变化。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [variant, setVariant] = useState(false);

  async function verify() {
    assertResult(
      [H1, P, Strong, EM, UL, LI].every((component) => typeof component === 'function'),
      'H1 / P / Strong / EM / UL / LI 存在未导出的组件'
    );
    const next = !variant;
    setVariant(next);
    return next
      ? '前置断言通过（6 个组件导出正常）；已切到第二组样本（标题：HarmonyOS SDK 57，列表二：第二项已更新），请目检预览。'
      : '前置断言通过（6 个组件导出正常）；已切回初始样本（标题：你好，列表二：第二项），请目检预览。';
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
          <Text style={styles.text}>{'1. 点击「切换文本」。'}</Text>
          <Text style={styles.text}>{'2. 核对标题和第二条列表项更新。再次点击回到原样。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'语义文本与列表'}>
        <DataRow label="当前样本" value={variant ? '第二组' : '初始组'} />
        <H1>{variant ? 'HarmonyOS SDK 57' : '你好'}</H1>
        <P>
          <Strong>粗体</Strong> · <EM>斜体</EM>
        </P>
        <UL>
          <LI>第一项</LI>
          <LI>{variant ? '第二项已更新' : '第二项'}</LI>
        </UL>
        <ActionButton
          label={'切换文本'}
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
