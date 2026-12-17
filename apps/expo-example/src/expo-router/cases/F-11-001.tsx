import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { CaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
export default function NestedNavigators() {
  const router = useRouter();
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>设备允许改变方向，或者分别使用窄屏和宽屏设备。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「打开双标签页」。在计数页增加一次计数，再切换到路径标签，最后切回计数页。</Text>
        <Text>2. 返回用例后点击「打开分栏页」。在主栏点选 A、B，分别观察详情。旋转设备后复测。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>标签切换后路径不同，原计数保留。详情随选项改变，宽布局并排，窄布局单栏切换。</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="顶部标签和分栏">
        <ActionButton label="打开双标签页" onPress={() => { setOpened(true); router.push('/nav-tabs'); }} />
        <ActionButton label="打开分栏页" onPress={() => { setOpened(true); router.push('/nav-split'); }} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult manual ready={opened} expected="核对路径、计数及宽窄布局，逐级返回能回到本用例。" />
      </Panel>
    </>
  );
}
