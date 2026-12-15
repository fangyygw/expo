import { randomUUID } from 'expo-crypto';
import { File, Paths, type DownloadTask } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { CaseResult, type CaseResultState } from '../../registry';
import { Panel, ActionRow, ActionButton, Note, DataRow, Field } from '../../ui';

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
      <Panel eyebrow="用例说明" title="下载、暂停、恢复和取消">
        <Note>
          使用大于 2 MiB 的 HTTPS 测试文件，服务端需支持 Range 和稳定的 ETag 或 Last-Modified。
        </Note>
        <Note>
          收到进度后暂停并恢复。检查服务器收到的 Range
          起点及文件摘要。服务器不支持分段时可重新下载。另起一次下载测试取消。
        </Note>
      </Panel>
      <Panel eyebrow="交互测试">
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
      <Panel eyebrow="Result">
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
