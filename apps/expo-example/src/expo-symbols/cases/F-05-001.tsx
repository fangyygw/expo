import { StyleSheet, Text, View } from 'react-native';
import { unstable_getMaterialSymbolSourceAsync } from 'expo-symbols';
import { useState } from 'react';
import { Image, Platform, type ImageSourcePropType } from 'react-native';
import { CaseConditionError } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = 'Android 有效名称返回可预览图片；鸿蒙返回 null。symbol=null 返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<ImageSourcePropType | null>(null);

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony')
      throw new CaseConditionError('请用 Android 或鸿蒙验证本用例。');
    setSource(null);
    const image = await unstable_getMaterialSymbolSourceAsync('home', 32, '#007AFF');
    const empty = await unstable_getMaterialSymbolSourceAsync(null, 32, '#007AFF');
    assertResult(empty === null, '空名称应返回 null');
    if (String(Platform.OS) === 'harmony') {
      assertResult(image === null, '鸿蒙返回了意外的符号图片');
      return 'home：null\n空名称：null';
    }
    assertResult(image !== null, 'Android 未生成有效图像源');
    setSource(image);
    return 'home：已返回图像源\n空名称：null';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'实际图像导出只在 Android 验证。鸿蒙实现返回 null。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「生成 home 符号图片」。'}</Text>
          <Text style={styles.text}>
            {'2. Android 上查看蓝色 home 图标是否出现。鸿蒙上核对 Result 显示 null。'}
          </Text>
          <Text style={styles.text}>{'3. 再次执行并核对 symbol=null 的结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'导出 Material 符号图片'}>
        <DataRow
          label="图片预览"
          value={
            source ? (
              <Image
                source={source}
                style={{ width: 32, height: 32 }}
                accessibilityLabel="home 符号"
              />
            ) : (
              '暂无图像'
            )
          }
        />
        <ActionButton
          label={'生成 home 符号图片'}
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
