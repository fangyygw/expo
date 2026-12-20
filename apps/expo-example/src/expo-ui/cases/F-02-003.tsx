import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@expo/ui';
import { useState } from 'react';
import { Platform } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const appIcon = require('../../../assets/app-icon.png');
const expected = '各平台选择对应的图标资源（HarmonyOS: star_fill，iOS: star.fill，Android: app-icon）。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<ReturnType<typeof Icon.select> | null>(null);
  async function verify() {
    const name = Icon.select({
      harmony: 'star_fill',
      ios: 'star.fill',
      android: appIcon,
    });
    if (Platform.OS === 'ios') {
      assertResult(String(name) === 'star.fill', '返回值与 iOS 图标不符');
    } else if (Platform.OS === 'android') {
      assertResult(name === appIcon, '返回值与 Android 图标资源不符');
    } else {
      assertResult(String(name) === 'star_fill', '返回值与鸿蒙图标不符');
    }
    setSource(name);
    return '图标资源：' + String(name);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用本页内置样本，可在真机反复测试。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「选择并预览系统图标」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看预览是否出现蓝色星形，再看 Result 是否显示 star_fill。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'选择并预览系统图标'}>
        {source != null && <Icon name={source} size={36} color="#007AFF" />}
        <ActionButton
          label={'选择并预览系统图标'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
