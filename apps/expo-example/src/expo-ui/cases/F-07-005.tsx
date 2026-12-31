import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'SegmentButton 支持 tab 与 capsule 两种鸿蒙原生分段样式、自定义配色、单项禁用与整体禁用，并与 selectedIndex 双向同步。';

const LABELS = ['日视图', '周视图', '月视图'];

export default function ArkUISegmentButtonCase() {
  const [tabIdx, setTabIdx] = useState(0);
  const [capsuleIdx, setCapsuleIdx] = useState(1);
  const [disabled, setDisabled] = useState(false);

  return (
    <ArkUiCaseShell
      componentName="SegmentButton"
      title="SegmentButton 原生分段按钮（Tab / Capsule）"
      steps={[
        '点击上方 Tab 风格与下方 Capsule 风格分段按钮，核对高亮滑块切换与索引读数同步。',
        '尝试点击 Capsule 里的禁用项「不可用」，确认无法切换；点击「开启整体禁用 / 解除整体禁用」验证整组锁死。',
        '点击「编程切至月视图」验证受控同步。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.SegmentButton === 'function', 'ArkUI.SegmentButton 未正确导出');
        return `SegmentButton Tab=${LABELS[tabIdx]}(${tabIdx}) · Capsule=${capsuleIdx} · disabled=${String(disabled)}`;
      }}>
      <ChipRow>
        <ActionButton label="编程切至月视图" onPress={() => setTabIdx(2)} />
        <ActionButton
          label={disabled ? '解除整体禁用' : '开启整体禁用'}
          onPress={() => setDisabled((d) => !d)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={14}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text fontSize={13} fontColor="#475569">
            {`Tab 分段风格（当前：${LABELS[tabIdx]}）`}
          </ArkUI.Text>
          <ArkUI.SegmentButton
            type="tab"
            options={LABELS}
            selectedIndex={tabIdx}
            disabled={disabled}
            onChange={setTabIdx}
            modifiers={[ArkModifiers.width('100%')]}
          />

          <ArkUI.Text fontSize={13} fontColor="#475569">
            Capsule 胶囊风格（含自定义配色与第 3 项禁用）
          </ArkUI.Text>
          <ArkUI.SegmentButton
            type="capsule"
            options={[
              { text: '标准' },
              { text: '高清' },
              { text: '不可用', enabled: false },
            ]}
            selectedIndex={capsuleIdx}
            tintColor="#059669"
            disabled={disabled}
            onChange={setCapsuleIdx}
            modifiers={[ArkModifiers.width('100%')]}
          />
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="Tab / Capsule 索引" value={`${tabIdx} (${LABELS[tabIdx]}) / ${capsuleIdx}`} />
    </ArkUiCaseShell>
  );
}
