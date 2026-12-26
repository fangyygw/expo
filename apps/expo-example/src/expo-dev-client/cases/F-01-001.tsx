import * as DevClient from 'expo-dev-client';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';

const expected = 'openMenu、hideMenu、closeMenu 均正常调用且页面状态保留，不残留弹窗。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verifyCycle() {
    DevClient.openMenu();
    await new Promise((r) => setTimeout(r, 250));
    DevClient.hideMenu();
    DevClient.closeMenu();
    return '已依次调用 DevClient.openMenu() → hideMenu() → closeMenu()，无异常。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，保持应用在前台。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证开发菜单闭环」，自动执行打开、隐藏与关闭。'}</Text>
          <Text style={styles.text}>{'2. 可选点击「仅打开开发菜单」人工核对界面显示。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="开发菜单打开与自动收起">
        <ActionRow>
          <ActionButton
            label="验证开发菜单闭环"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyCycle)}
          />
          <ActionButton
            label="仅打开开发菜单"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() =>
              void run(() => {
                DevClient.openMenu();
                return '已调用 DevClient.openMenu()，请目视核对后关闭。';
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
