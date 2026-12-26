import * as DevMenu from 'expo-dev-menu';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';

const expected = 'openMenu、hideMenu、closeMenu 均可正常调用且应用状态保持稳定，不残留遮罩。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verifyCycle() {
    DevMenu.openMenu();
    await new Promise((r) => setTimeout(r, 250));
    DevMenu.hideMenu();
    DevMenu.closeMenu();
    return '已依次执行 openMenu() → hideMenu() → closeMenu()，无异常。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用，保持开发包在前台运行。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证菜单开关闭环」，自动依次打开、隐藏、关闭开发菜单。'}</Text>
          <Text style={styles.text}>{'2. 可选点击「仅打开菜单」人工观察菜单界面后手动关闭。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开、隐藏与关闭开发菜单">
        <ActionRow>
          <ActionButton
            label="验证菜单开关闭环"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyCycle)}
          />
          <ActionButton
            label="仅打开菜单"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() =>
              void run(() => {
                DevMenu.openMenu();
                return '已调用 DevMenu.openMenu()，请目视确认后关闭。';
              })
            }
          />
        </ActionRow>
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
