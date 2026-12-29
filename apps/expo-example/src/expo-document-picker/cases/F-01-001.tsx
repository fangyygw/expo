import {
  getDocumentAsync,
  type DocumentPickerOptions,
  type DocumentPickerResult,
} from 'expo-document-picker';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { verifyDocumentPickerResult } from '../verifyResult';

const presets: { label: string; options?: DocumentPickerOptions }[] = [
  { label: '单选并复制到缓存' },
  { label: '多选图片或 PDF', options: { type: ['image/*', 'application/pdf'], multiple: true } },
  { label: '单选图片，不复制', options: { type: 'image/*', copyToCacheDirectory: false } },
];
const expected = '成功时显示文件信息。取消时返回 canceled=true、assets=null，并能再次打开选择器。';

function formatTimestamp(ms: number): string {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return String(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function clearCopies(disposals: (() => void)[]) {
  for (const dispose of disposals.splice(0)) {
    try {
      dispose();
    } catch (error) {
      console.warn('清理文档选择缓存副本失败', error);
    }
  }
}

export default function DocumentPickerScenario() {
  const { state, run } = useCaseResult();
  const [selection, setSelection] = useState<{ label: string; result: DocumentPickerResult }>();
  const disposals = useRef<(() => void)[]>([]);
  const active = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    active.current = true;
    const copies = disposals.current;
    return () => {
      active.current = false;
      clearCopies(copies);
    };
  }, []);

  function pick({ label, options }: (typeof presets)[number]) {
    if (busy.current) return;
    busy.current = true;
    setSelection(undefined);
    clearCopies(disposals.current);

    void run(async () => {
      const copies: (() => void)[] = [];
      try {
        const result = options ? await getDocumentAsync(options) : await getDocumentAsync();
        const message = verifyDocumentPickerResult(result, options, (dispose) =>
          copies.push(dispose)
        );
        if (active.current) {
          disposals.current.push(...copies.splice(0));
          setSelection({ label, result });
        }
        if (options?.multiple && !result.canceled && result.assets.length < 2) {
          throw new CaseConditionError('本次只选了一个文件，请选择至少两个文件来完成多选验证。');
        }
        return message;
      } finally {
        clearCopies(copies);
        busy.current = false;
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；在设备文件管理中准备两张测试图片或一张图片和一个 PDF。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {
              '1. 点击「单选并复制到缓存」，选择一份测试文件，核对文件名、MIME、大小、修改时间和 URI。'
            }
          </Text>
          <Text style={styles.text}>
            {'2. 点击「多选图片或 PDF」，在系统选择器选至少两份测试文件，回来核对数量和逐条回显。'}
          </Text>
          <Text style={styles.text}>
            {'3. 点击「单选图片，不复制」，选择一张图，核对仍返回文件信息。'}
          </Text>
          <Text style={styles.text}>
            {'4. 用任一按钮再次打开选择器，这次取消；确认回显清空后，再选一次检查恢复。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 缓存单选在原生端返回一条记录，缓存副本可读取，大小与返回值一致（Web 端跳过缓存副本校验）。'}
          </Text>
          <Text style={styles.text}>
            {'• 多选返回至少两条记录；不复制时返回所选文件 URI，不验证缓存副本。'}
          </Text>
          <Text style={styles.text}>
            {'• 取消显示 canceled=true 和 assets=null，随后可以重新打开并选择。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="系统文件选择器">
        <ActionRow>
          {presets.map((preset) => (
            <ActionButton
              key={preset.label}
              label={preset.label}
              disabled={state.phase === 'running'}
              onPress={() => pick(preset)}
            />
          ))}
        </ActionRow>
        {selection && (
          <>
            <DataRow label="当前操作" value={selection.label} />
            <DataRow label="canceled" value={String(selection.result.canceled)} />
            {selection.result.canceled ? (
              <DataRow label="assets" value="null" />
            ) : (
              <>
                <DataRow label="文件数量" value={selection.result.assets.length} />
                {selection.result.assets.map((asset, index) => (
                  <View key={`${asset.uri}-${index}`} style={styles.file}>
                    <DataRow label="文件名" value={asset.name} />
                    <DataRow label="MIME 类型" value={asset.mimeType || '未提供'} />
                    <DataRow
                      label="文件大小"
                      value={asset.size === undefined ? '未提供' : `${asset.size} B`}
                    />
                    <DataRow
                      label="最后修改时间"
                      value={formatTimestamp(asset.lastModified)}
                    />
                    <DataRow label="URI" value={asset.uri} />
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  file: {
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#D1D5DB',
  },
});
