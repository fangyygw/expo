import { File, Paths } from 'expo-file-system';
import { getThumbnailAsync } from 'expo-video-thumbnails';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '空路径、不存在的本地文件、伪造的非视频文件以及不可达远程 URL 均应抛出错误拒绝，不能崩溃或返回空缩略图，且临时测试文件在结束后被彻底清理。';

async function expectThumbnailReject(
  label: string,
  uri: string
): Promise<string> {
  try {
    const res = await getThumbnailAsync(uri, { time: 0 });
    try {
      const produced = new File(res.uri);
      if (produced.exists) produced.delete();
    } catch {
      // Ignore cleanup error on unexpected success.
    }
    throw new Error(`${label} 预期应拒绝，但意外返回了 ${res.uri} (${res.width}×${res.height})。`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith(`${label} 预期应拒绝`)) {
      throw error;
    }
    const code =
      typeof (error as { code?: unknown })?.code === 'string'
        ? `[${(error as { code: string }).code}] `
        : '';
    const message = error instanceof Error ? error.message : String(error);
    return `${label}: 预期拒绝 ${code}${message}`;
  }
}

export default function InvalidVideoSourceCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  function verify() {
    setLogs([]);
    void run(async () => {
      const stepLogs: string[] = [];
      const missingFile = new File(Paths.cache, `missing-video-thumb-${Date.now()}.mp4`);
      const fakeFile = new File(Paths.cache, `corrupt-video-thumb-${Date.now()}.mp4`);

      try {
        stepLogs.push(await expectThumbnailReject('1. 空路径 URI', ''));
        stepLogs.push(await expectThumbnailReject('2. 不存在的本地文件', missingFile.uri));

        fakeFile.create({ overwrite: true });
        fakeFile.write('not a valid mp4 payload');
        assertResult(fakeFile.exists, '创建临时伪造测试文件失败。');
        stepLogs.push(await expectThumbnailReject('3. 伪造的非视频文本文件', fakeFile.uri));

        stepLogs.push(
          await expectThumbnailReject(
            '4. 不可达远程 URL',
            'https://example.invalid/not-found-video.mp4'
          )
        );
      } finally {
        if (fakeFile.exists) {
          fakeFile.delete();
        }
      }

      assertResult(!fakeFile.exists, '临时伪造测试文件清理失败。');
      stepLogs.push('5. 临时文件清理: 已确认删除');
      setLogs(stepLogs);
      return stepLogs.join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；仅在应用缓存目录写入并自动清理临时测试文件，无需手动准备素材。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「执行无效视频源校验」，依次测试空路径、不存在文件、伪造非视频文件与不可达远程 URL。'}
          </Text>
          <Text style={styles.text}>
            {'2. 观察下方步骤日志与 Result 区域，核对 4 项非法输入均返回明确错误信息。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="异常输入与错误路径">
        <ActionButton
          label={state.phase === 'running' ? '校验中...' : '执行无效视频源校验'}
          disabled={state.phase === 'running'}
          onPress={verify}
        />
        {logs.length > 0 && (
          <View style={styles.logBox}>
            {logs.map((line, index) => (
              <Text key={`${index}-${line}`} style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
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
  logBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  logLine: {
    color: '#1F2937',
    fontSize: 12,
    lineHeight: 18,
  },
});
