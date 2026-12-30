import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Rating 支持可交互星级滑动/点击评分、半星/整星步进（stepSize）、自定义星数以及只读 indicator 模式展示。';

export default function ArkUIRatingCase() {
  const [rating, setRating] = useState(3.5);
  const [stepSize, setStepSize] = useState(0.5);
  const [changeCount, setChangeCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Rating"
      title="Rating 原生星级评分（半星 / 整星 / 只读指示器）"
      steps={[
        '在上方交互式 Rating 星星上点击或左右滑动，观察评分读数与下方只读指示器同步更新。',
        '切换步长（0.5 半星 / 1.0 整星），再次拖动核对步进精度。',
        '点击下方「只读 indicator」确认不可交互拖动。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Rating === 'function', 'ArkUI.Rating 未正确导出');
        return `Rating value=${rating}/5 · stepSize=${stepSize} · onChange=${changeCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`步长: ${stepSize}`}
          onPress={() => setStepSize((s) => (s === 0.5 ? 1 : 0.5))}
        />
        <ActionButton label="设为 2.5 星" onPress={() => setRating(2.5)} />
        <ActionButton label="设为满分 5 星" onPress={() => setRating(5)} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={14}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(16),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text fontSize={14} fontWeight="bold" fontColor="#182431">
            {`交互式评分：${rating.toFixed(1)} / 5.0`}
          </ArkUI.Text>
          <ArkUI.Rating
            rating={rating}
            indicator={false}
            stars={5}
            stepSize={stepSize}
            onChange={(val) => {
              setRating(val);
              setChangeCount((c) => c + 1);
            }}
            modifiers={[ArkModifiers.size({ width: 240, height: 42 })]}
          />
          <ArkUI.Divider />
          <ArkUI.Row space={8} alignItems="center">
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              只读 indicator 同步展示：
            </ArkUI.Text>
            <ArkUI.Rating
              rating={rating}
              indicator
              stars={5}
              stepSize={0.5}
              modifiers={[ArkModifiers.size({ width: 120, height: 22 })]}
            />
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前评分 / 回调次数" value={`${rating.toFixed(1)} / ${changeCount}`} />
    </ArkUiCaseShell>
  );
}
