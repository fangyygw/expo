import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { Table, Caption, THead, TBody, TFoot, TR, TH, TD } from '@expo/html-elements';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '表注、两列表头、两条表身和合计行均可见，数据变化后表格结构保持。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [variant, setVariant] = useState(false);

  async function verify() {
    assertResult(
      [Table, Caption, THead, TBody, TFoot, TR, TH, TD].every(
        (component) => typeof component === 'function'
      ),
      'Table 相关组件存在未导出的项'
    );
    const next = !variant;
    setVariant(next);
    return next
      ? '前置断言通过（8 个表格组件导出正常）；数据已切为照片=3、视频=1、合计=4，请目检列对齐。'
      : '前置断言通过（8 个表格组件导出正常）；数据已切回照片=2、视频=1、合计=3，请目检列对齐。';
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
          <Text style={styles.text}>{'1. 点击「切换表格数据」。'}</Text>
          <Text style={styles.text}>{'2. 核对照片数量 2 → 3、合计 3 → 4；视频仍为 1。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'表头、表身与汇总'}>
        <DataRow label="当前样本" value={variant ? '第二组' : '初始组'} />
        <Table>
          <Caption>测试交易汇总</Caption>
          <THead>
            <TR>
              <TH>项目</TH>
              <TH>数量</TH>
            </TR>
          </THead>
          <TBody>
            <TR>
              <TD>照片</TD>
              <TD>{variant ? '3' : '2'}</TD>
            </TR>
            <TR>
              <TD>视频</TD>
              <TD>1</TD>
            </TR>
          </TBody>
          <TFoot>
            <TR>
              <TH>合计</TH>
              <TD>{variant ? '4' : '3'}</TD>
            </TR>
          </TFoot>
        </Table>
        <ActionButton
          label={'切换表格数据'}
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
