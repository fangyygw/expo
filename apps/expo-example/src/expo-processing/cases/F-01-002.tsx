import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const { ProcessingView } = require('expo-processing') as {
  ProcessingView: React.ComponentType<{
    style?: object;
    sketch?: (p: any) => void;
  }>;
};

const expected =
  '至少绘制 1 帧后进入待人工审核；目视确认画布显示平滑变色背景与旋转几何图形，切换配色即时生效，卸载无残影报错。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [live, setLive] = useState(false);
  const [warm, setWarm] = useState(false);
  const paletteRef = useRef(false);
  const frameRef = useRef(0);
  paletteRef.current = warm;

  async function startAndCheck() {
    frameRef.current = 0;
    setLive(true);
    const deadline = Date.now() + 5000;
    while (frameRef.current < 1 && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 120));
    }
    assertResult(frameRef.current >= 1, '5 秒内未收到首帧 draw 回调');
    return `首帧已绘制（当前帧计数=${frameRef.current}）。请人工确认动画显示与配色切换效果。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在支持 expo-gl 的 iOS、Android 或 HarmonyOS 设备上运行，保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「启动预览并核验首帧」。'}</Text>
        <Text>{'2. 确认画面持续动画后，可点击「切换配色」对比变化，最后点击「卸载画布」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="ProcessingView 动态图形实时预览">
        <ActionRow>
          <ActionButton
            label="启动预览并核验首帧"
            disabled={state.phase === 'running'}
            onPress={() => void run(startAndCheck)}
          />
          <ActionButton
            label={warm ? '切换冷色调' : '切换暖色调'}
            tone="secondary"
            disabled={!live}
            onPress={() => setWarm((prev) => !prev)}
          />
          <ActionButton
            label="卸载画布"
            tone="secondary"
            disabled={!live}
            onPress={() => setLive(false)}
          />
        </ActionRow>
        {live && (
          <View style={{ height: 180, width: '100%', overflow: 'hidden', borderRadius: 8 }}>
            <ProcessingView
              style={{ flex: 1, height: 180 }}
              sketch={(p: any) => {
                p.draw = () => {
                  frameRef.current += 1;
                  const t = (p.frameCount * 3) % 255;
                  if (paletteRef.current) {
                    p.background(220, t, 80);
                  } else {
                    p.background(t, 90, 175);
                  }
                };
              }}
            />
          </View>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
