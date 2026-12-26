import { useState } from 'react';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Note, Panel, DataRow } from '../ui';

type Grant = { granted: boolean; status: string; canAskAgain: boolean };
export function DataCase({
  name,
  detail,
  request,
  execute,
  preview,
}: {
  name: string;
  detail: string;
  request: () => Promise<Grant>;
  execute: (note: (value: string) => void) => Promise<string>;
  preview?: React.ReactNode;
}) {
  const { state, run } = useCaseResult();
  const [asked, setAsked] = useState(false);
  const [permission, setPermission] = useState('未请求');
  const [progress, setProgress] = useState<string[]>([]);
  const running = state.phase === 'running';
  return (
    <>
      <Panel eyebrow="操作说明" title={name}>
        <Note>{detail}</Note>
        <Note>先申请权限。拒绝后不会执行写入。仅清理本页新建的记录。请等待清理结束后再返回。</Note>
        {preview}
        <DataRow label="本次授权" value={permission} />
        <ActionButton
          label="申请系统权限"
          disabled={running}
          onPress={() =>
            void run(async () => {
              setAsked(false);
              setProgress([]);
              setPermission('请求中');
              try {
                const p = await request();
                setPermission(p.granted ? '允许' : p.canAskAgain ? '已拒绝' : '请在系统设置中授权');
                if (!p.granted) {
                  throw new CaseConditionError(
                    '权限未授予，未写入（请在系统设置授权，HarmonyOS 通讯录受限权限需配置对应 ACL 签名）。'
                  );
                }
                return '已授权，可运行下面的操作';
              } catch (error) {
                setPermission((prev) => (prev === '请求中' ? '请求失败' : prev));
                throw error;
              }
            })
          }
        />
        <ActionButton
          label="创建测试记录并核对"
          disabled={running || permission !== '允许'}
          onPress={() =>
            void run(async () => {
              setAsked(true);
              setProgress([]);
              return execute((step) => setProgress((prev) => [...prev, step]));
            })
          }
        />
      </Panel>
      <Panel title="操作记录">
        {progress.map((step, i) => (
          <DataRow key={i} label={String(i + 1)} value={step} />
        ))}
        {asked || state.phase === 'error' ? (
          <CaseResult state={state} expected="所有操作和清理都完成后，检查每一步的结果。" />
        ) : (
          <Note>授权通过后还需要运行数据检查。</Note>
        )}
      </Panel>
    </>
  );
}
