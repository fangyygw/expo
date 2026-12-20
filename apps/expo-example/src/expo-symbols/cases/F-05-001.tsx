import { unstable_getMaterialSymbolSourceAsync } from 'expo-symbols';
import { useState } from 'react';
import { Image, Platform, type ImageSourcePropType } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { ActionButton, DataRow, Note, Panel } from '../../ui';
import { SymbolSpecPanel } from '../SymbolCase';
import { symbolCases } from '../config';

export default function TestCase() {
  const spec = symbolCases['F-05-001'];
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<ImageSourcePropType | null>(null);

  async function verify(): Promise<string> {
    setSource(null);
    if (String(Platform.OS) === 'harmony') {
      const image = await unstable_getMaterialSymbolSourceAsync('home', 32, '#007AFF');
      const empty = await unstable_getMaterialSymbolSourceAsync(null, 32, '#007AFF');
      assertResult(image === null, 'HarmonyOS 兼容空桩应返回 null，但返回了非空结果');
      assertResult(empty === null, 'symbol=null 应返回 null');
      throw new CaseConditionError(
        'unstable_getMaterialSymbolSourceAsync 为 Android 平台特有 API（@platform android，用于将 Material Symbols 字体渲染为图片），HarmonyOS 不适用。HarmonyOS 端已确认安全空桩调用返回 null 且不崩溃；在 HarmonyOS 上请直接使用 <SymbolView name={{ harmony: "house_fill" }} /> 渲染系统符号。'
      );
    }

    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `unstable_getMaterialSymbolSourceAsync 为 Android 平台特有 API（@platform android），当前平台（${Platform.OS}）不适用。`
      );
    }

    const image = await unstable_getMaterialSymbolSourceAsync('home', 32, '#007AFF');
    const empty = await unstable_getMaterialSymbolSourceAsync(null, 32, '#007AFF');
    assertResult(empty === null, '空名称应返回 null');
    assertResult(image !== null, 'Android 未生成有效图像源');
    setSource(image);
    return 'Android 导出成功：\nhome：已返回有效图像源\n空名称：null';
  }

  return (
    <>
      <SymbolSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <DataRow label="平台标注" value="@platform android（HarmonyOS 不适用）" />
        <DataRow
          label="图片预览"
          value={
            source ? (
              <Image
                source={source}
                style={{ width: 32, height: 32 }}
                accessibilityLabel="home 符号"
              />
            ) : (
              '暂无图像'
            )
          }
        />
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <Note>
          unstable_getMaterialSymbolSourceAsync 仅在 Android 上通过 expo-font 渲染 Material Symbols 图片；HarmonyOS 与 iOS 一致提供安全空桩返回 null，点击按钮后在 HarmonyOS 上应进入「条件不满足」。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={spec.expected} state={state} />
      </Panel>
    </>
  );
}
