import {
  Button,
  Checkbox,
  Collapsible,
  Column,
  FieldGroup,
  Host,
  List,
  ListItem,
  RNHostView,
  Row,
  ScrollView,
  Slider,
  Spacer,
  Switch,
  Text as UIText,
} from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '全部通用基础控件（含 filled/outlined/text/自定义子节点 Button、flexible Spacer、FieldGroup Header/Footer、RNHostView）在当前平台正常渲染并响应交互。';

export default function UniversalControlsCase() {
  const { state, run } = useCaseResult();
  const [pressCount, setPressCount] = useState(0);
  const [switchOn, setSwitchOn] = useState(true);
  const [checked, setChecked] = useState(false);
  const [sliderValue, setSliderValue] = useState(0.5);
  const [expanded, setExpanded] = useState(true);
  const [selectedRow, setSelectedRow] = useState('未点击');

  async function verify() {
    const components = [
      Host,
      Column,
      Row,
      Spacer,
      UIText,
      Button,
      Switch,
      Checkbox,
      Slider,
      Collapsible,
      List,
      ListItem,
      FieldGroup,
      ScrollView,
      RNHostView,
    ];
    assertResult(
      components.every((item) => typeof item === 'function'),
      '部分 @expo/ui 通用控件未正确导出'
    );
    assertResult(
      typeof FieldGroup.Section === 'function' &&
        typeof FieldGroup.SectionHeader === 'function' &&
        typeof FieldGroup.SectionFooter === 'function',
      'FieldGroup 复合子组件未完整导出'
    );
    return (
      `前置断言通过（15 个通用控件及 FieldGroup 复合槽位导出完整）\n` +
      `Button 点击=${pressCount} · Switch=${String(switchOn)} · Checkbox=${String(checked)}\n` +
      `Slider=${sliderValue.toFixed(2)} · Collapsible=${expanded ? '展开' : '折叠'} · ListItem=${selectedRow}`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {
              '1. 依次点击「原生按钮 / 描边按钮 / 文本按钮 / 自定义按钮」、切换 Switch 与 Checkbox、拖动 Slider、折叠/展开 Collapsible 并点击 ListItem。'
            }
          </Text>
          <Text style={styles.text}>
            {'2. 观察 Spacer flexible 撑开效果、RNHostView 嵌入原生 RN 文本、以及 FieldGroup.SectionHeader/Footer 渲染无裁切。'}
          </Text>
          <Text style={styles.text}>{'3. 点击「记录通用控件状态」，核对前置断言通过并人工目检。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="通用基础控件组合">
        <Host matchContents={{ vertical: true }} style={styles.host}>
          <Column spacing={10}>
            <Row alignment="center" spacing={8}>
              <Button label="原生按钮" onPress={() => setPressCount((n) => n + 1)} />
              <Spacer size={4} />
              <Button
                variant="outlined"
                label="描边按钮"
                onPress={() => setPressCount((n) => n + 1)}
              />
            </Row>
            <Row alignment="center" spacing={8} style={styles.fullWidth}>
              <Button
                variant="text"
                label="文本按钮"
                onPress={() => setPressCount((n) => n + 1)}
              />
              <Spacer flexible />
              <Button onPress={() => setPressCount((n) => n + 1)}>
                <UIText>自定义按钮</UIText>
              </Button>
            </Row>
            <Switch label="通知开关" value={switchOn} onValueChange={setSwitchOn} />
            <Checkbox label="同意协议" value={checked} onValueChange={setChecked} />
            <Slider value={sliderValue} min={0} max={1} step={0.1} onValueChange={setSliderValue} />
            <Collapsible label="折叠详情" isOpen={expanded} onOpenChange={setExpanded}>
              <RNHostView matchContents>
                <Text style={styles.rnEmbeddedText}>
                  RNHostView 嵌入内容：React Native 原生文本正常显示。
                </Text>
              </RNHostView>
            </Collapsible>
            <ScrollView direction="horizontal" showsIndicators={false} style={{ height: 32 }}>
              <Row spacing={8}>
                <UIText>标签 A</UIText>
                <UIText>标签 B</UIText>
                <UIText>标签 C</UIText>
              </Row>
            </ScrollView>
            <List>
              <ListItem supportingText="点击测试行交互" onPress={() => setSelectedRow('第一行')}>
                列表项一
              </ListItem>
              <ListItem supportingText="点击测试第二行" onPress={() => setSelectedRow('第二行')}>
                列表项二
              </ListItem>
            </List>
            <FieldGroup style={{ height: 156 }}>
              <FieldGroup.Section>
                <FieldGroup.SectionHeader>
                  <UIText>自定义分组头</UIText>
                </FieldGroup.SectionHeader>
                <UIText>分组设置项一</UIText>
                <UIText>分组设置项二</UIText>
                <FieldGroup.SectionFooter>
                  <UIText>分组说明页脚文案</UIText>
                </FieldGroup.SectionFooter>
              </FieldGroup.Section>
            </FieldGroup>
          </Column>
        </Host>
        <DataRow label="按钮点击次数" value={String(pressCount)} />
        <DataRow label="Switch / Checkbox" value={`${String(switchOn)} / ${String(checked)}`} />
        <DataRow label="Slider 数值" value={sliderValue.toFixed(2)} />
        <DataRow label="最近点击列表项" value={selectedRow} />
        <ActionButton
          label="记录通用控件状态"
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
  host: { width: '100%' },
  fullWidth: { width: '100%' },
  rnEmbeddedText: { color: '#374151', fontSize: 13 },
});
