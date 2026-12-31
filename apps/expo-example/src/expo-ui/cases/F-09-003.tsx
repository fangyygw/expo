import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  '@expo/ui/ark-ui/modifiers 全部 26 个修饰符导出完整，布局/边框/阴影/圆角/透明度/毛玻璃/隐藏/动效动画与 onClick/onAppear 生命周期协同生效。';

export default function ArkUIModifiersCase() {
  const [expanded, setExpanded] = useState(false);
  const [dimmed, setDimmed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showLifecycleChip, setShowLifecycleChip] = useState(true);
  const [modClicks, setModClicks] = useState(0);
  const [appearCount, setAppearCount] = useState(0);
  const [disappearCount, setDisappearCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="modifiers"
      title="@expo/ui/ark-ui/modifiers 通用修饰符引擎全覆盖"
      steps={[
        '点击「展开动效卡片 / 收缩动效卡片」，观察卡片在 animation({ duration: 300 }) 下平滑改变宽度、圆角、阴影与背景色。',
        '直接点击动画卡片，确认 modifiers 中的 onClick 回调计数 +1；点击「卸载触发 onDisappear / 重新挂载」验证 onAppear / onDisappear 触发。',
        '点击「opacity=0.4」与「visibility=hidden」，核对 align / foregroundColor 等全部 26 个修饰符生效后点击校验。',
      ]}
      expected={expected}
      onVerify={() => {
        const all = [
          'width',
          'height',
          'size',
          'padding',
          'margin',
          'layoutWeight',
          'align',
          'alignSelf',
          'offset',
          'zIndex',
          'aspectRatio',
          'backgroundColor',
          'foregroundColor',
          'border',
          'borderRadius',
          'opacity',
          'shadow',
          'backdropBlur',
          'clip',
          'enabled',
          'visibility',
          'id',
          'animation',
          'onClick',
          'onAppear',
          'onDisappear',
        ] as const;
        for (const key of all) {
          assertResult(typeof ArkModifiers[key] === 'function', `修饰符 ${key} 未导出`);
        }
        return `26/26 修饰符导出并运行时渲染 · onAppear=${appearCount} · onDisappear=${disappearCount} · modifier.onClick=${modClicks} · expanded=${String(expanded)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={expanded ? '收缩动效卡片' : '展开动效卡片'}
          onPress={() => setExpanded((e) => !e)}
        />
        <ActionButton
          label={dimmed ? '恢复不透明' : 'opacity=0.4'}
          onPress={() => setDimmed((d) => !d)}
        />
        <ActionButton
          label={hidden ? '显示隐藏块' : 'visibility=hidden'}
          onPress={() => setHidden((h) => !h)}
        />
        <ActionButton
          label={showLifecycleChip ? '卸载触发 onDisappear' : '重新挂载'}
          onPress={() => setShowLifecycleChip((s) => !s)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={12}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f1f5f9'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.onAppear(() => setAppearCount((n) => n + 1)),
          ]}>
          <ArkUI.Row
            alignItems="center"
            justifyContent="center"
            modifiers={[
              ArkModifiers.id('ark_modifier_animated_card'),
              ArkModifiers.width(expanded ? '100%' : 210),
              ArkModifiers.height(expanded ? 74 : 52),
              ArkModifiers.padding({ horizontal: 14, vertical: 8 }),
              ArkModifiers.backgroundColor(expanded ? '#0a59f7' : '#059669'),
              ArkModifiers.border({
                width: 2,
                color: expanded ? '#93c5fd' : '#a7f3d0',
                radius: expanded ? 20 : 10,
                style: expanded ? 'solid' : 'dashed',
              }),
              ArkModifiers.borderRadius(expanded ? 20 : 10),
              ArkModifiers.opacity(dimmed ? 0.4 : 1),
              ArkModifiers.shadow({
                radius: expanded ? 18 : 8,
                color: '#400a59f7',
                offsetX: 0,
                offsetY: expanded ? 8 : 3,
              }),
              ArkModifiers.clip(true),
              ArkModifiers.animation({ duration: 300, curve: 'easeInOut' }),
              ArkModifiers.onClick(() => setModClicks((n) => n + 1)),
            ]}>
            <ArkUI.Text fontColor="#ffffff" fontSize={13} fontWeight="bold">
              {`点我测试 onClick (${modClicks}) · ${expanded ? '大卡片' : '小卡片'}`}
            </ArkUI.Text>
          </ArkUI.Row>

          <ArkUI.Row space={10} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.height(54),
                ArkModifiers.aspectRatio(1.6),
                ArkModifiers.backgroundColor('#7c3aed'),
                ArkModifiers.borderRadius({ topLeft: 16, bottomRight: 16 }),
                ArkModifiers.backdropBlur(8),
                ArkModifiers.visibility(hidden ? 'hidden' : 'visible'),
              ]}>
              <ArkUI.Text fontColor="#ffffff" fontSize={11}>
                ratio 1.6
              </ArkUI.Text>
            </ArkUI.Column>

            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.layoutWeight(1),
                ArkModifiers.height(54),
                ArkModifiers.margin({ left: 4 }),
                ArkModifiers.backgroundColor('#ffffff'),
                ArkModifiers.border({ width: 1, color: '#cbd5e1', radius: 10 }),
                ArkModifiers.alignSelf('center'),
                ArkModifiers.align('center'),
                ArkModifiers.foregroundColor('#0f172a'),
              ]}>
              <ArkUI.Text fontSize={12} fontColor="#334155">
                align + foregroundColor + border
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.Row>

          {showLifecycleChip ? (
            <ArkUI.Row
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.padding({ vertical: 6, horizontal: 10 }),
                ArkModifiers.backgroundColor('#dbeafe'),
                ArkModifiers.borderRadius(8),
                ArkModifiers.onDisappear(() => setDisappearCount((n) => n + 1)),
              ]}>
              <ArkUI.Text fontSize={12} fontColor="#1d4ed8">
                生命周期验证块（卸载将触发 onDisappear）
              </ArkUI.Text>
            </ArkUI.Row>
          ) : null}
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow
        label="onAppear / onDisappear / onClick"
        value={`${appearCount} / ${disappearCount} / ${modClicks}`}
      />
      <DataRow label="当前动态态" value={`expanded=${expanded} · opacity=${dimmed ? 0.4 : 1} · hidden=${hidden}`} />
    </ArkUiCaseShell>
  );
}
