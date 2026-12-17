import { randomUUID } from 'expo-crypto';
import { File, Paths, type DownloadTask } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { CaseResult, type CaseResultState } from '../../registry';
import { StyleSheet, Text, View } from 'react-native';
import { Panel, ActionRow, ActionButton, DataRow, Field, palette } from '../../ui';

export default function TransferCase() {
  const [url, setURL] = useState('');
  const [md5, setMD5] = useState('');
  const [status, setStatus] = useState('待执行');
  const [progress, setProgress] = useState('0');
  const [result, setResult] = useState<CaseResultState>({ phase: 'idle' });
  const task = useRef<DownloadTask | null>(null);
  const file = useRef<File | null>(null);
  const alive = useRef(true);
  const checkpoint = useRef(0);
  function clear() {
    const previous = task.current;
    task.current = null;
    previous?.cancel();
    previous?.release();
    if (file.current?.exists) file.current.delete();
    file.current = null;
    checkpoint.current = 0;
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clear();
    };
  }, []);
  async function transfer(resume: boolean) {
    if (!/^https:\/\//.test(url)) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入测试用 HTTPS 文件地址' });
      return;
    }
    let job = task.current;
    try {
      if (!resume) {
        clear();
        file.current = new File(Paths.cache, 'download-' + randomUUID() + '.bin');
        job = File.createDownloadTask(url, file.current, {
          onProgress: (event) => {
            if (alive.current && task.current === job) {
              checkpoint.current = event.bytesWritten;
              setProgress(event.bytesWritten + ' / ' + event.totalBytes + ' B');
            }
          },
        });
        task.current = job;
      }
      if (!job) return;
      setResult({ phase: 'running' });
      setStatus('下载中');
      const target = await (resume ? job.resumeAsync() : job.downloadAsync());
      if (!alive.current || job !== task.current) return;
      if (!target) {
        setStatus('已暂停');
        setResult({ phase: 'idle', output: '已保存 ' + checkpoint.current + ' B。请继续或取消。' });
        return;
      }
      if (target.size !== checkpoint.current || !target.size)
        throw new Error('最终字节计数与文件不符');
      if (md5.trim() && target.md5?.toLowerCase() !== md5.trim().toLowerCase())
        throw new Error('摘要不一致');
      setStatus('完成');
      setResult({ phase: 'success', output: target.size + ' B · MD5 ' + target.md5 });
    } catch (error) {
      if (alive.current && job === task.current) {
        setResult({ phase: 'error', output: String(error) });
        setStatus('失败');
      }
    }
  }
  const busy = status === '下载中' || status === '已暂停';
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            设备已联网。准备大于 2 MiB 的 HTTPS 测试文件，服务端支持 Range，并提供稳定的 ETag 或
            Last-Modified。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            1. 在「HTTPS 文件地址」填入测试地址，可填「预期 MD5（可选）」后点「开始」。
          </Text>
          <Text style={styles.text}>
            2. 当「已写字节」开始增长时点「暂停」，等待「状态」变为「已暂停」，记下暂停时的字节数。
          </Text>
          <Text style={styles.text}>
            3. 点击「恢复」。在服务端日志核对 Range 起点，下载完成后到 Result 核对文件大小和 MD5。
          </Text>
          <Text style={styles.text}>
            4. 再点「开始」并在下载途中点「取消并清理」，核对状态和字节计数。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            • 服务端续传起点与暂停的字节数相同。最终文件非空，大小与最终进度一致；填写 MD5
            时摘要应匹配。
          </Text>
          <Text style={styles.text}>• 不支持分段的服务可能重新下载，无法用来验证续传起点。</Text>
          <Text style={styles.text}>• 取消后状态显示「已清理」，进度归零，未完成文件被清理。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="开始下载、暂停并恢复">
        <Field
          label="HTTPS 文件地址"
          value={url}
          editable={!busy}
          autoCapitalize="none"
          onChangeText={setURL}
        />
        <Field label="预期 MD5（可选）" value={md5} editable={!busy} onChangeText={setMD5} />
        <DataRow label="状态" value={status} />
        <DataRow label="已写字节" value={progress} />
        <ActionRow>
          <ActionButton label="开始" disabled={busy} onPress={() => void transfer(false)} />
          <ActionButton
            label="暂停"
            disabled={status !== '下载中'}
            onPress={() =>
              void task.current
                ?.pauseAsync()
                .catch((e) => setResult({ phase: 'error', output: String(e) }))
            }
          />
          <ActionButton
            label="恢复"
            disabled={status !== '已暂停'}
            onPress={() => void transfer(true)}
          />
          <ActionButton
            label="取消并清理"
            tone="secondary"
            onPress={() => {
              clear();
              setStatus('已清理');
              setResult({ phase: 'idle' });
              setProgress('0');
            }}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          manual
          ready={status === '完成'}
          expected="大小、摘要一致，服务端续传起点与暂停字节数匹配。"
          state={result}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
