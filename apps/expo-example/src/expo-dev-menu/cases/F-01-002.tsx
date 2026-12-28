import * as DevMenu from 'expo-dev-menu';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '合法自定义菜单项可成功注册；重复名称在 HarmonyOS 被 ERR_DEV_MENU_ITEM 拦截；点击未显式传 shouldCollapse 的菜单项应触发回调并自动收起菜单；结束后恢复为空列表。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [callbackCount, setCallbackCount] = useState(0);

  useEffect(() => {
    return () => {
      void DevMenu.registerDevMenuItems([]).catch(() => {});
    };
  }, []);

  async function verify() {
    const logs: string[] = [];
    try {
      await DevMenu.registerDevMenuItems([
        { name: 'Expo DevMenu 测试项 A', callback: () => {} },
        { name: 'Expo DevMenu 测试项 B', shouldCollapse: true, callback: () => {} },
      ]);
      logs.push('已注册 2 条合法自定义菜单项');
      if (String(Platform.OS) === 'harmony') {
        let rejected = false;
        try {
          await DevMenu.registerDevMenuItems([
            { name: '重复项', callback: () => {} },
            { name: '重复项', callback: () => {} },
          ]);
        } catch (error) {
          const code = (error as { code?: string })?.code;
          assertResult(
            code === 'ERR_DEV_MENU_ITEM' || /distinct nonempty/i.test(String(error)),
            `重复菜单项错误码不符：${String(error)}`
          );
          rejected = true;
          logs.push(`重复名称已拦截（code=${String(code ?? 'unknown')}）`);
        }
        assertResult(rejected, '重复名称未被拦截。');
      }
      return logs.join('\n');
    } finally {
      await DevMenu.registerDevMenuItems([]);
    }
  }

  async function registerAndOpenCallback() {
    await DevMenu.registerDevMenuItems([
      {
        name: '触发回调测试项',
        callback: () => {
          setCallbackCount((c) => c + 1);
        },
      },
    ]);
    DevMenu.openMenu();
    return '已注册「触发回调测试项」（省略 shouldCollapse，默认自动收起）并打开菜单，请点击该菜单项验证回调次数递增与自动收起。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；离开页面或运行自动校验结束时会自动清空自定义菜单项。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证自定义菜单项」校验注册与重复名称拦截。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「注册并打开菜单验证回调」，在弹出的开发菜单中点击「触发回调测试项」，确认菜单自动收起且回调次数加 1。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="注册自定义菜单项与重复拦截">
        <DataRow label="回调触发次数" value={String(callbackCount)} />
        <ActionRow>
          <ActionButton
            label="验证自定义菜单项"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          <ActionButton
            label="注册并打开菜单验证回调"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(registerAndOpenCallback)}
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
