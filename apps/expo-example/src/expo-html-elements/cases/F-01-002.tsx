import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import {
  H1,
  H2,
  H3,
  H4,
  H5,
  H6,
  Header,
  Main,
  Article,
  Section,
  Nav,
  Aside,
  Footer,
  Div,
  P,
} from '@expo/html-elements';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '六级标题按顺序显示，导航、正文、侧栏和页脚各保留内容，侧栏可切换。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [variant, setVariant] = useState(false);

  async function verify() {
    assertResult(
      [H1, H2, H3, H4, H5, H6, Header, Main, Article, Section, Nav, Aside, Footer, Div, P].every(
        (component) => typeof component === 'function'
      ),
      'H1–H6 或语义布局组件存在未导出的项'
    );
    const next = !variant;
    setVariant(next);
    return next
      ? '前置断言通过（15 个标题与布局组件导出正常）；侧栏已切换为「侧栏已更新」，请目检六级标题字号递减与区域顺序。'
      : '前置断言通过（15 个标题与布局组件导出正常）；侧栏已切回「侧栏内容」，请目检预览。';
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
          <Text style={styles.text}>{'1. 点击「切换区域内容」。'}</Text>
          <Text style={styles.text}>
            {'2. 从页首向下检查六级标题；查看侧栏从「侧栏内容」改为「侧栏已更新」。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'标题层级与区域布局'}>
        <DataRow label="当前样本" value={variant ? '第二组' : '初始组'} />
        <Div>
          <Header>
            <H1>一级标题</H1>
            <Nav>
              <P>导航区域</P>
            </Nav>
          </Header>
          <Main>
            <Article>
              <H2>二级标题</H2>
              <Section>
                <H3>三级标题</H3>
                <H4>四级标题</H4>
                <H5>五级标题</H5>
                <H6>六级标题</H6>
              </Section>
              <Aside>
                <P>{variant ? '侧栏已更新' : '侧栏内容'}</P>
              </Aside>
            </Article>
          </Main>
          <Footer>
            <P>页脚区域</P>
          </Footer>
        </Div>
        <ActionButton
          label={'切换区域内容'}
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
