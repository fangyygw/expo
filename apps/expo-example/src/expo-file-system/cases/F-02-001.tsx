import { randomUUID } from 'expo-crypto';
import { File, Paths, type DownloadTask } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { CaseResult, type CaseResultState } from '../../registry';
import { ActionButton, ActionRow, DataRow, Field, Panel } from '../../ui';
import { ExplanationPanel, StepLogBox, formatBytes, shortUri } from '../FileCaseLayout';

const PRESET_URLS = [
  {
    label: '填入 3 MiB Range 地址',
    url: 'https://speed.cloudflare.com/__down?bytes=3145728',
  },
  {
    label: '填入 10 MiB 文件',
    url: 'https://proof.ovh.net/files/10Mb.dat',
  },
];

export default function TransferCase() {
  const [url, setURL] = useState('');
  const [md5, setMD5] = useState('');
  const [status, setStatus] = useState('待执行');
  const [taskState, setTaskState] = useState('idle');
  const [progress, setProgress] = useState('0');
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<CaseResultState>({ phase: 'idle' });
  const task = useRef<DownloadTask | null>(null);
  const file = useRef<File | null>(null);
  const alive = useRef(true);
  const checkpoint = useRef(0);
  const lastLoggedStep = useRef(0);

  function appendLog(line: string) {
    if (!alive.current) return;
    setLogs((prev) => [...prev, `${prev.length + 1}. ${line}`]);
  }

  function clear() {
    const previous = task.current;
    task.current = null;
    previous?.cancel();
    previous?.release();
    if (file.current?.exists) file.current.delete();
    file.current = null;
    checkpoint.current = 0;
    lastLoggedStep.current = 0;
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clear();
    };
  }, []);

  async function transfer(resume: boolean) {
    if (!/^https:\/\//.test(url.trim())) {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: '请输入测试用 HTTPS 文件地址（可点击上方预设按钮一键填入）',
      });
      return;
    }
    const targetUrl = url.trim();
    let job = task.current;
    try {
      if (!resume) {
        clear();
        setLogs([]);
        file.current = new File(Paths.cache, 'download-' + randomUUID() + '.bin');
        job = File.createDownloadTask(targetUrl, file.current, {
          onProgress: (event) => {
            if (alive.current && task.current === job) {
              checkpoint.current = event.bytesWritten;
              setProgress(event.bytesWritten + ' / ' + event.totalBytes + ' B');
              if (
                event.bytesWritten > 0 &&
                (event.bytesWritten - lastLoggedStep.current >= 512 * 1024 ||
                  (event.totalBytes > 0 && event.bytesWritten === event.totalBytes))
              ) {
                lastLoggedStep.current = event.bytesWritten;
                appendLog(`进度：${event.bytesWritten} / ${event.totalBytes} B`);
              }
            }
          },
        });
        task.current = job;
        appendLog(`创建 DownloadTask：state=${job.state}`);
        appendLog(`目标文件：${shortUri(file.current.uri)}`);
        appendLog(`下载地址：${targetUrl}`);
      } else {
        appendLog(`从暂停状态恢复：checkpoint=${checkpoint.current} B, state=${job?.state}`);
      }
      if (!job) return;
      setResult({ phase: 'running' });
      setStatus('下载中');
      setTaskState('active');
      const target = await (resume ? job.resumeAsync() : job.downloadAsync());
      if (!alive.current || job !== task.current) return;
      setTaskState(job.state);
      if (!target) {
        setStatus('已暂停');
        const saved = job.savable();
        appendLog(
          `已暂停：bytes=${checkpoint.current} B, state=${job.state}, resumeDataLen=${saved.resumeData?.length ?? 0}`
        );
        setResult({
          phase: 'idle',
          output: `已保存 ${checkpoint.current} B（state=${job.state}）。请点击「恢复」继续或「取消并清理」。`,
        });
        return;
      }
      const actualMd5 = target.md5 ?? '';
      appendLog(
        `下载完成：size=${formatBytes(target.size)}, state=${job.state}, MD5=${actualMd5}`
      );
      if (target.size !== checkpoint.current || !target.size) {
        throw new Error(
          `最终字节计数与文件不符：file.size=${target.size}, progress=${checkpoint.current}`
        );
      }
      if (md5.trim() && actualMd5.toLowerCase() !== md5.trim().toLowerCase()) {
        throw new Error(`摘要不一致：actual=${actualMd5}, expected=${md5.trim()}`);
      }
      setStatus('完成');
      setResult({
        phase: 'success',
        output: `大小 ${formatBytes(target.size)} · state=${job.state} · MD5 ${actualMd5}`,
      });
    } catch (error) {
      if (alive.current && job === task.current) {
        const msg = error instanceof Error ? error.message : String(error);
        appendLog(`异常：${msg} (state=${job?.state ?? 'unknown'})`);
        setTaskState(job?.state ?? 'error');
        setResult({ phase: 'error', output: msg });
        setStatus('失败');
      }
    }
  }

  const busy = status === '下载中' || status === '已暂停';
  return (
    <>
      <ExplanationPanel
        precondition="设备已联网。准备支持 Range 并提供稳定 ETag 或 Last-Modified 的 HTTPS 测试文件（建议 > 2 MiB，可点击快捷按钮填入预设测速地址或手动替换为内网地址）。"
        steps={[
          '1. 点击预设按钮填入 HTTPS 测试地址（或手动输入），可选填「预期 MD5（可选）」，再点击「开始」。',
          '2. 当「已写字节」开始增长时点击「暂停」，等待「状态」变为「已暂停」，记录步骤日志中的暂停字节数。',
          '3. 点击「恢复」，观察日志与服务端 Range 起点；下载完成后在 Result 核对文件大小和 MD5。',
          '4. 可再次点击「开始」并在下载途中点击「取消并清理」，确认状态归零且临时文件已删除。',
        ]}
        expected={[
          '服务端续传起点与暂停字节数一致。',
          '最终文件非空，size 与最终进度字节数一致；填写 MD5 时摘要完全匹配。',
          '不支持 Range 的服务可能回退为整文件重新下载。',
          '取消后状态显示「已清理」，进度归零，未完成临时文件被删除。',
        ]}
      />
      <Panel eyebrow="交互测试" title="开始下载、暂停并恢复">
        <ActionRow>
          {PRESET_URLS.map((preset) => (
            <ActionButton
              key={preset.label}
              label={preset.label}
              tone="secondary"
              disabled={busy}
              onPress={() => setURL(preset.url)}
            />
          ))}
        </ActionRow>
        <Field
          label="HTTPS 文件地址"
          value={url}
          editable={!busy}
          autoCapitalize="none"
          placeholder="https://..."
          onChangeText={setURL}
        />
        <Field
          label="预期 MD5（可选）"
          value={md5}
          editable={!busy}
          placeholder="留空则不校验"
          onChangeText={setMD5}
        />
        <DataRow label="状态" value={`${status} (${taskState})`} />
        <DataRow label="已写字节" value={progress} />
        <ActionRow>
          <ActionButton label="开始" disabled={busy} onPress={() => void transfer(false)} />
          <ActionButton
            label="暂停"
            disabled={status !== '下载中'}
            onPress={() =>
              void task.current?.pauseAsync().catch((e) => {
                appendLog(`暂停失败：${String(e)}`);
                setResult({ phase: 'error', output: String(e) });
              })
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
              setTaskState('cancelled');
              setResult({ phase: 'idle' });
              setProgress('0');
              appendLog('已取消任务并清理临时文件');
            }}
          />
        </ActionRow>
        <StepLogBox logs={logs} />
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
