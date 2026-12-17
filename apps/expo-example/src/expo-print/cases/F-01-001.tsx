import { printToFileAsync, type FilePrintOptions } from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, palette } from '../../ui';
import { verifyPdf } from '../verifyPdf';

const formats = [
  { label: '纵向 PDF', orientation: 'portrait', width: 612, height: 792, base64: false },
  { label: '横向 PDF + Base64', orientation: 'landscape', width: 792, height: 612, base64: true },
] as const;
const pdfExpected = '缓存文件非空且包含 PDF 文件头。请求 Base64 时，返回内容与文件一致。';
type PdfPreview = Awaited<ReturnType<typeof verifyPdf>> & { format: (typeof formats)[number] };

function clearPdf(dispose: () => void) {
  try {
    dispose();
  } catch (error) {
    console.warn('清理打印用例的 PDF 失败', error);
  }
}

export default function PrintScenario() {
  const generation = useCaseResult();
  const sharing = useCaseResult();
  const [pdf, setPdf] = useState<PdfPreview>();
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const mounted = useRef(true);
  const busy = generation.state.phase === 'running' || sharing.state.phase === 'running';

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (cleanup.current) clearPdf(cleanup.current);
      cleanup.current = undefined;
    };
  }, []);

  function generate(format: (typeof formats)[number]) {
    setPdf(undefined);
    if (cleanup.current) clearPdf(cleanup.current);
    cleanup.current = undefined;

    void generation.run(async () => {
      const options: FilePrintOptions = {
        html: `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
          body { font: 18px sans-serif; padding: 36px; color: #17223b; }
          h1 { color: #145fc1; }
          section { border: 2px solid #145fc1; padding: 16px; }
          </style></head><body><h1>Expo SDK 57 打印测试</h1>
          <section><p>${format.label}</p>
          <p>请求页面尺寸：${format.width} × ${format.height}</p></section></body></html>`,
        width: format.width,
        height: format.height,
        base64: format.base64,
      };
      const result = await printToFileAsync(options);
      let dispose: (() => void) | undefined;
      try {
        const preview = await verifyPdf(result, options, (release) => {
          dispose = release;
        });
        if (mounted.current) {
          cleanup.current = dispose;
          dispose = undefined;
          setPdf({ ...preview, format });
        }
        return `${format.label} · ${preview.size} B · 文件头 %PDF-`;
      } finally {
        if (dispose) clearPdf(dispose);
      }
    });
  }

  function sharePdf(uri: string) {
    void sharing.run(async () => {
      if (!(await isAvailableAsync())) throw new CaseConditionError('当前设备未提供系统分享面板。');
      await shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      return '已打开分享流程。可在系统面板中选择能查看 PDF 的应用。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 HTML，生成 PDF 无需连接打印机。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「纵向 PDF」，在结果区依次核对请求页面尺寸、文件大小和 PDF URI。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「横向 PDF + Base64」，比较新的请求尺寸和 Base64 长度。'}
          </Text>
          <Text style={styles.text}>
            {'3. 如果设备有 PDF 查看应用，可用「分享 PDF」打开生成文件，核对标题和文档内容。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {
              '• 纵向请求为 612 × 792，横向请求为 792 × 612。两次成功时文件大小大于 0，文件头为 %PDF-。'
            }
          </Text>
          <Text style={styles.text}>
            {'• 横向请求返回非空 Base64，内容与缓存文件一致；纵向显示 Base64 未请求。'}
          </Text>
          <Text style={styles.text}>
            {
              '• 鸿蒙若未返回 numberOfPages，页数栏显示「接口未返回」；如果出现渲染超时，应记录实际失败。'
            }
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="生成 PDF">
        <ActionRow>
          {formats.map((format) => (
            <ActionButton
              key={format.orientation}
              label={format.label}
              disabled={busy}
              onPress={() => generate(format)}
            />
          ))}
        </ActionRow>
        {pdf && (
          <>
            <DataRow label="请求页面尺寸" value={`${pdf.format.width} × ${pdf.format.height}`} />
            <DataRow label="文件大小" value={`${pdf.size} B`} />
            <DataRow label="页数" value={pdf.numberOfPages ?? '接口未返回'} />
            <DataRow label="Base64 长度" value={pdf.base64Length ?? '未请求'} />
            <DataRow label="PDF URI" value={pdf.uri} />
            <ActionButton
              label="分享 PDF"
              tone="secondary"
              disabled={busy}
              onPress={() => sharePdf(pdf.uri)}
            />
            {sharing.state.phase !== 'idle' && (
              <Note>{sharing.state.output ?? '正在打开分享面板…'}</Note>
            )}
          </>
        )}
      </Panel>
      <Panel eyebrow="Result" title="PDF 生成结果">
        <CaseResult expected={pdfExpected} state={generation.state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
