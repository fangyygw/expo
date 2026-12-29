import { Host, Icon } from '@expo/ui';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const appIcon = require('../../../assets/app-icon.png');
const expected =
  'Icon.select 在各平台选择对应图标（HarmonyOS: star_fill，iOS: star.fill，Android: app-icon），在 Host 内正确预览且响应 onPress 点击。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<ReturnType<typeof Icon.select> | null>(null);
  const [tapCount, setTapCount] = useState(0);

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
    } else if (String(Platform.OS) === 'harmony') {
      assertResult(String(name) === 'star_fill', '返回值与鸿蒙图标不符');
    } else {
      assertResult(name != null, '未返回有效图标资源');
    }
    setSource(name);
    return `图标资源：${String(name)} · 当前点击次数：${tapCount}`;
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
          <Text style={styles.text}>{'1. 点击「选择并预览系统图标」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Host 内的蓝色星形图标与应用图标预览，并点击图标确认「图标点击次数」递增。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'选择并预览系统图标'}>
        {source != null && (
          <Host matchContents>
            <Icon
              name={source}
              size={36}
              color="#007AFF"
              accessibilityLabel="示例星形图标"
              onPress={() => setTapCount((c) => c + 1)}
            />
          </Host>
        )}
        <Host matchContents>
          <Icon
            name={Icon.select({ harmony: appIcon, ios: 'photo.fill', android: appIcon })}
            size={36}
            accessibilityLabel="图片源图标"
            onPress={() => setTapCount((c) => c + 1)}
          />
        </Host>
        <DataRow label="图标点击次数" value={String(tapCount)} />
        <ActionButton
          label={'选择并预览系统图标'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
