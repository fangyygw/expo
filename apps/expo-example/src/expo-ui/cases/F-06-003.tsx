import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Image 支持本地 require 资源与国内 HTTPS 图源、全 6 种 objectFit 裁切模式、圆角/圆形裁切，以及 onComplete / onError 回调。';

const LOCAL_ICON = require('../../../assets/app-icon.png') as number;
const REMOTE_URL = 'https://www.baidu.com/img/PCtm_d9c8750bed0b3c7d089fa7d55720d6cf.png';
const BROKEN_URL = 'https://127.0.0.1:1/non-existent-image.png';

const FITS: Array<'cover' | 'contain' | 'fill' | 'scaleDown' | 'auto' | 'none'> = [
  'cover',
  'contain',
  'fill',
  'scaleDown',
  'auto',
  'none',
];

export default function ArkUIImageCase() {
  const [sourceMode, setSourceMode] = useState<'local' | 'remote' | 'broken'>('local');
  const [fitIdx, setFitIdx] = useState(0);
  const [completeInfo, setCompleteInfo] = useState('待加载');
  const [errorInfo, setErrorInfo] = useState('无');

  const objectFit = FITS[fitIdx]!;
  const activeSource =
    sourceMode === 'local' ? LOCAL_ICON : sourceMode === 'remote' ? REMOTE_URL : BROKEN_URL;

  return (
    <ArkUiCaseShell
      componentName="Image"
      title="Image 原生图片组件（本地 / 远程 / ObjectFit / 回调）"
      steps={[
        '观察本地应用图标与圆形头像裁切渲染清晰，确认 onComplete 回报真实像素尺寸。',
        '依次切换 objectFit 模式（cover/contain/fill/scaleDown/auto/none）以及「远程国内图源」与「错误源」。',
        '切至错误源后确认 onError 捕获回调且无崩溃，切回本地/远程图源后正常恢复。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Image === 'function', 'ArkUI.Image 未正确导出');
        return `Image source=${sourceMode} · objectFit=${objectFit} · onComplete=${completeInfo} · onError=${errorInfo}`;
      }}>
      <ChipRow>
        <ActionButton
          label="本地资源"
          onPress={() => {
            setSourceMode('local');
            setErrorInfo('无');
          }}
        />
        <ActionButton
          label="国内 HTTPS"
          onPress={() => {
            setSourceMode('remote');
            setErrorInfo('无');
          }}
        />
        <ActionButton label="测试错误源" onPress={() => setSourceMode('broken')} />
        <ActionButton
          label={`fit: ${objectFit}`}
          onPress={() => setFitIdx((i) => (i + 1) % FITS.length)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          space={14}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Image
            source={activeSource}
            objectFit={objectFit}
            interpolation="high"
            onComplete={(e) => {
              if (e.loadingStatus === 1 || e.width > 0) {
                setCompleteInfo(`${e.width}×${e.height} (status=${e.loadingStatus})`);
              }
            }}
            onError={(e) => setErrorInfo(e.message || 'load failed')}
            modifiers={[
              ArkModifiers.size({ width: 150, height: 96 }),
              ArkModifiers.backgroundColor('#e2e8f0'),
              ArkModifiers.borderRadius(10),
              ArkModifiers.clip(true),
            ]}
          />
          <ArkUI.Column space={6} alignItems="center">
            <ArkUI.Image
              source={LOCAL_ICON}
              objectFit="cover"
              modifiers={[
                ArkModifiers.size({ width: 64, height: 64 }),
                ArkModifiers.borderRadius(32),
                ArkModifiers.border({ width: 2, color: '#0a59f7', radius: 32 }),
                ArkModifiers.clip(true),
              ]}
            />
            <ArkUI.Text fontSize={11} fontColor="#64748b">
              圆形头像裁切
            </ArkUI.Text>
          </ArkUI.Column>
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="当前源 / objectFit" value={`${sourceMode} / ${objectFit}`} />
      <DataRow label="onComplete" value={completeInfo} />
      <DataRow label="onError" value={errorInfo} />
    </ArkUiCaseShell>
  );
}
