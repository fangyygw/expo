import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'QRCode 原生渲染可扫描二维码，支持动态切换编码内容、前景色/背景色主题以及 contentOpacity 透明度。';

const PAYLOADS = [
  'https://docs.expo.dev/versions/v57.0.0/',
  'HarmonyOS @expo/ui/ark-ui QRCode',
  'EXPO-ARKUI-2026',
];

const THEMES = [
  { label: '经典黑白', fg: '#182431', bg: '#ffffff' },
  { label: '鸿蒙蓝', fg: '#0a59f7', bg: '#eff6ff' },
  { label: '深翠绿', fg: '#065f46', bg: '#ecfdf5' },
];

export default function ArkUIQRCodeCase() {
  const [payloadIdx, setPayloadIdx] = useState(0);
  const [themeIdx, setThemeIdx] = useState(0);
  const [opacity, setOpacity] = useState(1);

  const value = PAYLOADS[payloadIdx]!;
  const theme = THEMES[themeIdx]!;

  return (
    <ArkUiCaseShell
      componentName="QRCode"
      title="QRCode 原生二维码（内容 / 配色 / 透明度）"
      steps={[
        '观察清晰渲染的原生二维码（可用另一台手机扫码验证内容与下方文本一致）。',
        '依次点击「切换二维码内容」「配色: ...」「透明度: ...」，核对二维码码图与配色同步变化。',
        '点击「记录并校验组件状态」，核对编码内容与主题色。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.QRCode === 'function', 'ArkUI.QRCode 未正确导出');
        return `QRCode value="${value}" · theme=${theme.label} · contentOpacity=${opacity}`;
      }}>
      <ChipRow>
        <ActionButton
          label="切换二维码内容"
          onPress={() => setPayloadIdx((i) => (i + 1) % PAYLOADS.length)}
        />
        <ActionButton
          label={`配色: ${theme.label}`}
          onPress={() => setThemeIdx((i) => (i + 1) % THEMES.length)}
        />
        <ActionButton
          label={`透明度: ${opacity}`}
          onPress={() => setOpacity((o) => (o === 1 ? 0.55 : 1))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={10}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(18),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.QRCode
            value={value}
            color={theme.fg}
            backgroundColor={theme.bg}
            contentOpacity={opacity}
            modifiers={[
              ArkModifiers.size({ width: 164, height: 164 }),
              ArkModifiers.padding(10),
              ArkModifiers.borderRadius(14),
            ]}
          />
          <ArkUI.Text fontSize={12} fontColor="#475569" textAlign="center">
            {value}
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前内容" value={value} />
      <DataRow label="配色 / 透明度" value={`${theme.label} / ${opacity}`} />
    </ArkUiCaseShell>
  );
}
