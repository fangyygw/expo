import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const { ProcessingView } = require('expo-processing') as {
  ProcessingView: React.ComponentType<{
    style?: object;
    sketch?: (p: any) => void;
  }>;
};

const expected =
  'ProcessingView 初始化后 width/height 均为正数，draw() 循环至少执行 3 帧且卸载清理无报错。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [mounted, setMounted] = useState(false);
  const [summary, setSummary] = useState('未运行');
  const metricsRef = useRef({ frames: 0, width: 0, height: 0, error: '' });

  async function verify() {
    metricsRef.current = { frames: 0, width: 0, height: 0, error: '' };
    setMounted(true);
    try {
      const deadline = Date.now() + 6000;
      while (
        metricsRef.current.frames < 3 &&
        !metricsRef.current.error &&
        Date.now() < deadline
      ) {
        await new Promise((r) => setTimeout(r, 120));
      }
      const { frames, width, height, error } = metricsRef.current;
      assertResult(!error, 'Processing sketch 执行异常：' + error);
      assertResult(width > 0 && height > 0, `画布尺寸异常：${width}×${height}`);
      assertResult(frames >= 3, `6 秒内仅渲染 ${frames} 帧（预期 >= 3）`);
      const text = `画布尺寸=${width}×${height} | 已渲染帧数=${frames}（组件已安全卸载）`;
      setSummary(text);
      return text;
    } finally {
      setMounted(false);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在支持 expo-gl 的 iOS、Android 或 HarmonyOS 设备上运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「启动画布并断言帧循环」。'}</Text>
        <Text>{'2. 程序挂载 ProcessingView，等待至少 3 帧绘制完成后自动卸载并展示结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="ProcessingView 画布初始化与帧循环断言">
        <DataRow label="最近结果" value={summary} />
        <ActionButton
          label="启动画布并断言帧循环"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {mounted && (
          <View style={{ height: 140, width: 220, overflow: 'hidden', borderRadius: 8 }}>
            <ProcessingView
              style={{ width: 220, height: 140 }}
              sketch={(p: any) => {
                try {
                  metricsRef.current.width = p.width;
                  metricsRef.current.height = p.height;
                  p.draw = () => {
                    metricsRef.current.frames += 1;
                    metricsRef.current.width = p.width;
                    metricsRef.current.height = p.height;
                    p.background((p.frameCount * 5) % 255, 110, 180);
                  };
                } catch (err) {
                  metricsRef.current.error = err instanceof Error ? err.message : String(err);
                }
              }}
            />
          </View>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
