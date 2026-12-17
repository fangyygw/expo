import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import { GlassContainer, GlassView } from 'expo-glass-effect';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '两个已挂载组件均提供 Ref，布局宽高均大于 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const container = useRef<View>(null);
  const glass = useRef<View>(null);
  const [outer, setOuter] = useState('');
  const [inner, setInner] = useState('');

  async function verify() {
    assertResult(container.current && glass.current && outer && inner, '视图未提供 Ref 或有效布局');
    return 'GlassContainer：' + outer + '\nGlassView：' + inner;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用已注册玻璃组件的鸿蒙 Demo，等待预览出现。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对视图 Ref」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看容器与玻璃视图的布局宽高，并确认两个引用都已绑定。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对两个玻璃视图的 Ref'}>
        <GlassContainer
          ref={container}
          style={{ height: 108, padding: 12, backgroundColor: '#DBEAFE' }}
          onLayout={({ nativeEvent: { layout } }) =>
            setOuter(
              layout.width > 0 && layout.height > 0
                ? Math.round(layout.width) + ' × ' + Math.round(layout.height)
                : ''
            )
          }>
          <GlassView
            ref={glass}
            glassEffectStyle="regular"
            style={{ height: 64 }}
            onLayout={({ nativeEvent: { layout } }) =>
              setInner(
                layout.width > 0 && layout.height > 0
                  ? Math.round(layout.width) + ' × ' + Math.round(layout.height)
                  : ''
              )
            }>
            <Text>玻璃视图样本</Text>
          </GlassView>
        </GlassContainer>
        <DataRow
          label="容器 / 玻璃布局"
          value={(outer || '待布局') + ' / ' + (inner || '待布局')}
        />
        <ActionButton
          label={'核对视图 Ref'}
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
