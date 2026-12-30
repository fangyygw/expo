import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Button 支持 capsule/normal/circle 形态、emphasized/normal/textual 样式、normal/small 尺寸、normal/error 角色、stateEffect、禁用态与自定义 ArkUI 子节点，且点击回调准确触发。';

export default function ArkUIButtonCase() {
  const [clicks, setClicks] = useState(0);
  const [lastTag, setLastTag] = useState('未点击');
  const [disabled, setDisabled] = useState(false);
  const [stateEffect, setStateEffect] = useState(true);

  const hit = (tag: string) => {
    setClicks((n) => n + 1);
    setLastTag(tag);
  };

  return (
    <ArkUiCaseShell
      componentName="Button"
      title="Button 原生按钮（全形态 / 角色 / 图文子节点）"
      steps={[
        '依次点击 Capsule / Normal / Circle 形态及 Emphasized / Normal / Textual / Error 角色按钮，确认点击计数递增。',
        '点击下方「图文组合按钮」，验证 Button 内部直接嵌套 ArkUI SymbolGlyph + Text。',
        '开启「禁用按钮」后点击主按钮，确认禁用期间不触发回调；关闭后恢复正常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Button === 'function', 'ArkUI.Button 未正确导出');
        return `Button 总点击=${clicks} · 最近触发=${lastTag} · disabled=${String(disabled)} · stateEffect=${String(stateEffect)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={disabled ? '取消禁用' : '开启禁用态'}
          onPress={() => setDisabled((d) => !d)}
        />
        <ActionButton
          label={`按压态动效: ${stateEffect ? '开' : '关'}`}
          onPress={() => setStateEffect((e) => !e)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={10}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Row space={8} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Button
              label="主强调按钮"
              type="capsule"
              buttonStyle="emphasized"
              stateEffect={stateEffect}
              onClick={() => hit('Emphasized Capsule')}
              modifiers={[ArkModifiers.enabled(!disabled), ArkModifiers.layoutWeight(1)]}
            />
            <ArkUI.Button
              label="常规按钮"
              type="normal"
              buttonStyle="normal"
              stateEffect={stateEffect}
              onClick={() => hit('Normal')}
              modifiers={[ArkModifiers.borderRadius(8), ArkModifiers.layoutWeight(1)]}
            />
          </ArkUI.Row>

          <ArkUI.Row space={8} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Button
              label="文本按钮"
              buttonStyle="textual"
              controlSize="small"
              onClick={() => hit('Textual')}
            />
            <ArkUI.Button
              label="小号"
              controlSize="small"
              buttonStyle="emphasized"
              onClick={() => hit('Small')}
            />
            <ArkUI.Button
              label="危险"
              role="error"
              controlSize="small"
              buttonStyle="emphasized"
              onClick={() => hit('Error Role')}
            />
            <ArkUI.Blank />
            <ArkUI.Button
              type="circle"
              buttonStyle="emphasized"
              onClick={() => hit('Circle')}
              modifiers={[ArkModifiers.size({ width: 38, height: 38 })]}>
              <ArkUI.SymbolGlyph name="plus" fontSize={18} fontColor="#ffffff" />
            </ArkUI.Button>
          </ArkUI.Row>

          <ArkUI.Button
            type="capsule"
            buttonStyle="emphasized"
            onClick={() => hit('Custom Children')}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height(44),
              ArkModifiers.backgroundColor('#059669'),
            ]}>
            <ArkUI.SymbolGlyph name="star_fill" fontSize={18} fontColor="#fde047" />
            <ArkUI.Text fontSize={15} fontWeight="medium" fontColor="#ffffff">
              自定义 ArkUI 图文子节点按钮
            </ArkUI.Text>
          </ArkUI.Button>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="累计点击次数" value={String(clicks)} />
      <DataRow label="最近触发按钮" value={lastTag} />
    </ArkUiCaseShell>
  );
}
