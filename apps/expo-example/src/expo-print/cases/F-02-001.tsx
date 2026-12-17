import { StyleSheet, Text, View } from 'react-native';
import { printAsync, printToFileAsync, type PrintOptions } from 'expo-print';
import { useEffect, useRef, useState } from 'react';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { verifyPdf } from '../verifyPdf';

const html =
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><h1>Expo SDK 57 系统打印面板测试</h1></html>';
const expected = '看到系统打印面板和测试文档，取消后回到用例页。';

export default function PrintPanelCase() {
  const { state, run } = useCaseResult();
  const [observed, setObserved] = useState(false);
  const active = useRef(true);
  const pdf = useRef<{ uri: string; dispose: () => void } | null>(null);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      try {
        pdf.current?.dispose();
      } catch (error) {
        console.warn('清理系统打印用例缓存失败', error);
      }
      pdf.current = null;
    };
  }, []);

  function openPanel() {
    setObserved(false);
    void run(async () => {
      if (!pdf.current) {
        const options = { html };
        const result = await printToFileAsync(options);
        let dispose: (() => void) | undefined;
        try {
          const file = await verifyPdf(result, options, (cleanup) => {
            dispose = cleanup;
          });
          if (!active.current) return '';
          pdf.current = { uri: file.uri, dispose: dispose! };
          dispose = undefined;
        } finally {
          dispose?.();
        }
      }
      const options: PrintOptions = { uri: pdf.current.uri };
      await printAsync(options);
      return '已提交打印请求。取消返回后，请手动确认是否看到面板。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用内置测试 PDF，由 Demo 自动生成。验收面板时无需连接打印机。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「打开打印面板」，等待 Demo 生成测试 PDF 并调用系统打印。'}
          </Text>
          <Text style={styles.text}>{'2. 看到面板后核对测试文档，再用系统取消或返回。'}</Text>
          <Text style={styles.text}>
            {'3. 只有亲眼看到打印面板并返回后，才点「已看到面板并取消返回」。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 能看到系统打印面板并取消返回，即可人工判定通过，无需实际出纸。'}
          </Text>
          <Text style={styles.text}>
            {'• 如果出现 201，则按打印权限缺口记录；未看到面板时不要手动确认 PASS。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开系统打印面板">
        <ActionButton
          label="打开打印面板"
          disabled={state.phase === 'running'}
          onPress={openPanel}
        />
        {state.phase === 'success' && !observed && (
          <ActionButton label="已看到面板并取消返回" onPress={() => setObserved(true)} />
        )}
      </Panel>
      <Panel eyebrow="Result" title="面板观察结果">
        <CaseResult
          state={observed ? { phase: 'success', output: '已手动确认面板并取消返回。' } : state}
          expected={expected}
          manual={!observed}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
