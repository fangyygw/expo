import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Chip 支持常规/激活态、小号尺寸、可关闭按钮与 onClick/onClose 回调；ChipGroup 支持单选与多选筛选并回调 selectedIndexes。';

const GROUP_ITEMS = ['全部', '推荐', '科技', '设计', '鸿蒙原生'];

export default function ArkUIChipCase() {
  const [activated, setActivated] = useState(true);
  const [closableVisible, setClosableVisible] = useState(true);
  const [closeCount, setCloseCount] = useState(0);
  const [multiple, setMultiple] = useState(false);
  const [selectedIndexes, setSelectedIndexes] = useState<number[]>([0]);

  return (
    <ArkUiCaseShell
      componentName="Chip"
      title="Chip / ChipGroup 原生操作块（点击 / 关闭 / 多选分组）"
      steps={[
        '点击上方「已激活 Chip / 点击激活」切换高亮激活状态；点击「可关闭标签」右侧 × 号触发 onClose 并隐藏。',
        '点击下方 ChipGroup 标签切换筛选选中项；点击「ChipGroup: 多选 → 单选 / 单选 → 多选」验证 multiple 行为。',
        '点击「记录并校验组件状态」，核对选中索引与事件计数。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Chip === 'function', 'ArkUI.Chip 未正确导出');
        assertResult(typeof ArkUI.ChipGroup === 'function', 'ArkUI.ChipGroup 未正确导出');
        const names = selectedIndexes.map((i) => GROUP_ITEMS[i] ?? String(i)).join(', ');
        return `Chip activated=${String(activated)} · closed=${closeCount} · ChipGroup multiple=${String(multiple)} · selected=[${names}]`;
      }}>
      <ChipRow>
        <ActionButton
          label={multiple ? 'ChipGroup: 多选 → 单选' : 'ChipGroup: 单选 → 多选'}
          onPress={() => {
            setMultiple((m) => {
              const next = !m;
              setSelectedIndexes(next ? [0, 2] : [0]);
              return next;
            });
          }}
        />
        {!closableVisible && (
          <ActionButton label="恢复可关闭 Chip" onPress={() => setClosableVisible(true)} />
        )}
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={12}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text fontSize={13} fontWeight="bold" fontColor="#475569">
            独立 Chip 操作块
          </ArkUI.Text>
          <ArkUI.Flex wrap="wrap" space={{ main: 8, cross: 8 }} modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Chip
              label={activated ? '已激活 Chip' : '点击激活'}
              activated={activated}
              backgroundColor="#e2e8f0"
              activatedBackgroundColor="#0a59f7"
              fontColor="#182431"
              activatedFontColor="#ffffff"
              onClick={() => setActivated((v) => !v)}
            />
            {closableVisible && (
              <ArkUI.Chip
                label="可关闭标签"
                allowClose
                backgroundColor="#fee2e2"
                fontColor="#b91c1c"
                onClose={() => {
                  setClosableVisible(false);
                  setCloseCount((c) => c + 1);
                }}
              />
            )}
            <ArkUI.Chip label="小号禁用" size="small" enabled={false} />
          </ArkUI.Flex>

          <ArkUI.Divider />

          <ArkUI.Text fontSize={13} fontWeight="bold" fontColor="#475569">
            {`ChipGroup 筛选组（${multiple ? '多选' : '单选'}）`}
          </ArkUI.Text>
          <ArkUI.ChipGroup
            items={GROUP_ITEMS}
            selectedIndexes={selectedIndexes}
            multiple={multiple}
            itemSpace={8}
            backgroundColor="#e2e8f0"
            fontColor="#182431"
            selectedBackgroundColor="#0a59f7"
            selectedFontColor="#ffffff"
            onChange={setSelectedIndexes}
          />
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow
        label="ChipGroup 已选"
        value={selectedIndexes.map((i) => GROUP_ITEMS[i] ?? String(i)).join(', ') || '无'}
      />
      <DataRow label="关闭次数" value={String(closeCount)} />
    </ArkUiCaseShell>
  );
}
