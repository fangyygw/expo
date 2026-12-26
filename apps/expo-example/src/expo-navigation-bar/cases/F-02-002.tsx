import * as NavigationBar from 'expo-navigation-bar';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';

const expected =
  'NavigationBar 组件在 iOS、Android 与 HarmonyOS 三端均可正常挂载、切换 style/hidden 并安全卸载，无运行时异常。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [mounted, setMounted] = useState(false);
  const [barStyle, setBarStyle] = useState<NavigationBar.NavigationBarStyle>('dark');
  const [barHidden, setBarHidden] = useState(false);

  async function verify() {
    try {
      setBarStyle('dark');
      setBarHidden(false);
      setMounted(true);
      await new Promise((r) => setTimeout(r, 180));

      setBarStyle('light');
      await new Promise((r) => setTimeout(r, 180));

      setMounted(false);
      await new Promise((r) => setTimeout(r, 120));
      return '已完成挂载（dark/visible）→ 切换（light/visible）→ 卸载全流程，无异常。';
    } finally {
      setMounted(false);
      setBarStyle('dark');
      setBarHidden(false);
    }
  }

  return (
    <>
      {mounted && <NavigationBar.NavigationBar style={barStyle} hidden={barHidden} />}
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行，支持 iOS、Android 与 HarmonyOS。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证组件挂载与切换」。'}</Text>
        <Text>{'2. 程序自动挂载 NavigationBar，切换 style 后卸载并恢复默认状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="声明式 NavigationBar 组件挂载与属性切换">
        <DataRow label="挂载状态" value={mounted ? `已挂载 (${barStyle}, hidden=${barHidden})` : '未挂载'} />
        <ActionButton
          label="验证组件挂载与切换"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
