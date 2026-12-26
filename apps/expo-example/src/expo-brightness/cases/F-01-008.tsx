import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { requireKnownMode, requireNear, requireSystemWrite } from '../brightnessChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '系统亮度读回接近目标，原值和模式在操作结束后恢复。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    await requireSystemWrite();
    const old = await Brightness.getSystemBrightnessAsync();
    const mode = await Brightness.getSystemBrightnessModeAsync();
    requireKnownMode(mode);
    const target = old < 0.55 ? 0.65 : 0.4;
    try {
      await Brightness.setSystemBrightnessAsync(target);
      requireNear(await Brightness.getSystemBrightnessAsync(), target);
      return `系统亮度读回约 ${target}，已恢复原值和模式。`;
    } finally {
      try {
        await Brightness.setSystemBrightnessAsync(old);
      } finally {
        await Brightness.setSystemBrightnessModeAsync(mode);
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {
              'Android 需授予 WRITE_SETTINGS；HarmonyOS 修改全局系统亮度需系统级权限 MANAGE_SETTINGS（普通应用显示条件不满足）；iOS 不适用。'
            }
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 先在「查询系统亮度写入权限」确认测试机已获授权。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「临时写入系统亮度后恢复」，查看读回值和恢复提示。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 已授权时系统亮度读回接近目标，结束后还原原亮度和模式。'}
          </Text>
          <Text style={styles.text}>{'• 权限不足时显示「条件不满足」，不写入系统设置。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="写入并恢复系统亮度">
        <ActionButton
          label="临时写入系统亮度后恢复"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
