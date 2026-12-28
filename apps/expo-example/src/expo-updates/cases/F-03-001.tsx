import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Alert } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag } from '../../ui';

const requirements =
  '请使用已启用 expo-updates 的独立发布包（非开发模式），配置字符串 runtimeVersion、HTTPS 更新服务及配套签名公钥证书。';

function requireUpdates() {
  if (__DEV__ || !Updates.isEnabled) {
    throw new CaseConditionError('当前安装包未开启远程更新。' + requirements);
  }
}

function describe(update?: Updates.UpdateInfo) {
  if (!update) return '无';
  return update.type === Updates.UpdateInfoType.ROLLBACK ? '回滚至内嵌版本' : update.updateId;
}

async function checkUpdate() {
  requireUpdates();
  const result = await Updates.checkForUpdateAsync();
  if (result.isRollBackToEmbedded) return '收到回滚指令，请点击下载以安排回滚。';
  if (result.isAvailable) return `可用版本 ${result.manifest.id}，尚未执行下载。`;
  return `本次没有可用更新（${result.reason}），未验证下载和重载。`;
}

async function fetchUpdate() {
  requireUpdates();
  const result = await Updates.fetchUpdateAsync();
  if (result.isRollBackToEmbedded) return '已安排回滚，下次冷启动应显示内嵌版本。';
  if (!result.isNew) throw new CaseConditionError('服务端未返回可下载的新版本或回滚指令。');
  return `已下载 ${result.manifest.id}。请记录此 ID，重载后核对当前版本。`;
}

async function readLogs() {
  const logs = await Updates.readLogEntriesAsync(60 * 60 * 1000);
  const recent = logs
    .sort((left, right) => right.timestamp - left.timestamp)
    .slice(0, 8)
    .map(
      (entry) =>
        `${new Date(entry.timestamp).toLocaleTimeString()} [${entry.level}] ${entry.code}\n${entry.message}`
    );
  return [`最近 1 小时共 ${logs.length} 条日志，显示最新 ${recent.length} 条。`, ...recent].join(
    '\n'
  );
}

export default function UpdateLifecycleCase() {
  const status = Updates.useUpdates();
  const current = status.currentlyRunning;
  const { run, state } = useCaseResult();
  const config = Constants.expoConfig?.updates;
  const busy =
    state.phase === 'running' ||
    status.isChecking ||
    status.isDownloading ||
    status.isStartupProcedureRunning ||
    status.isRestarting;
  const enabled = Updates.isEnabled && !__DEV__;
  const target = describe(status.downloadedUpdate);

  function confirmReload() {
    if (busy || !enabled || !status.isUpdatePending) return;
    Alert.alert(
      '确认重载应用？',
      `即将重启应用，未保存的页面状态会丢失。\n待应用版本为 ${target}`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '立即重载',
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              requireUpdates();
              await Updates.reloadAsync();
              return '已请求重载。请在重启后核对实际启动版本。';
            }),
        },
      ]
    );
  }

  function confirmClear() {
    Alert.alert('清空本机更新日志？', '全部历史更新日志将被删除，建议先记录验收结果。', [
      { text: '取消', style: 'cancel' },
      {
        text: '确认清空',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await Updates.clearLogEntriesAsync();
            return '已请求清空日志。' + (await readLogs());
          }),
      },
    ]);
  }

  return (
    <>
      <Panel eyebrow="用例说明" title="检查、下载与启动切换">
        <Note>
          {requirements} 当前页面不会自动重载。下载完成后，下一次冷启动也会应用待切换版本。
        </Note>
        <Note>
          记录当前版本，检查更新并下载。待切换版本出现后先取消一次重载，确认页面保留，再确认重载并重新打开本页核对版本。断网检查时应显示错误且保留当前版本。
        </Note>
      </Panel>
      <Panel eyebrow="安装包配置" title="远程更新">
        <Tag tone={enabled ? 'success' : 'neutral'}>{enabled ? '已启用' : '条件不满足'}</Tag>
        <DataRow label="构建模式" value={__DEV__ ? '开发模式' : '生产模式'} />
        <DataRow label="运行时版本" value={current.runtimeVersion || '未配置'} />
        <DataRow
          label="更新服务"
          value={config?.url?.startsWith('https://') ? 'HTTPS' : '未发现 HTTPS 配置'}
        />
        <DataRow
          label="签名证书"
          value={config?.codeSigningCertificate ? '已声明' : '公开配置未声明'}
        />
        <DataRow label="频道" value={current.channel || '未指定'} />
        <DataRow label="自动检查" value={Updates.checkAutomatically ?? '未知'} />
        {!enabled && <Note>可查看本机启动状态和日志。远程检查、下载和重载暂无法验收。</Note>}
      </Panel>
      <Panel eyebrow="当前启动" title={current.isEmbeddedLaunch ? '内嵌版本' : '下载版本'}>
        <DataRow label="当前版本 ID" value={current.updateId ?? '无'} />
        <DataRow label="发布时间" value={current.createdAt?.toLocaleString() ?? '无'} />
        <DataRow
          label="启动耗时"
          value={current.launchDuration == null ? '未知' : `${current.launchDuration} ms`}
        />
        <DataRow
          label="资源来源"
          value={
            Updates.isUsingEmbeddedAssets
              ? '内嵌'
              : `本地缓存 ${Object.keys(Updates.localAssets).length} 项`
          }
        />
        <DataRow
          label="恢复启动"
          value={current.isEmergencyLaunch ? current.emergencyLaunchReason || '是' : '否'}
        />
        <DataRow label="重载次数" value={status.restartCount} />
      </Panel>
      <Panel eyebrow="交互测试" title="更新进度">
        <DataRow
          label="最近检查"
          value={status.lastCheckForUpdateTimeSinceRestart?.toLocaleString() ?? '本次启动尚未检查'}
        />
        <DataRow
          label="可用版本"
          value={status.isUpdateAvailable ? describe(status.availableUpdate) : '无'}
        />
        <DataRow label="待切换版本" value={status.isUpdatePending ? target : '无'} />
        {status.isStartupProcedureRunning && <Note>启动检查中</Note>}
        {status.isChecking && <Note>正在检查服务端清单</Note>}
        {status.isDownloading && (
          <Note>正在下载 {Math.round((status.downloadProgress ?? 0) * 100)}%</Note>
        )}
        {status.isRestarting && <Note>正在重载</Note>}
        {status.checkError && <Note>检查错误 · {status.checkError.message}</Note>}
        {status.downloadError && <Note>下载错误 · {status.downloadError.message}</Note>}
        <ActionRow>
          <ActionButton disabled={busy} label="检查更新" onPress={() => void run(checkUpdate)} />
          <ActionButton
            disabled={busy || !enabled || !status.isUpdateAvailable || status.isUpdatePending}
            label="下载更新或安排回滚"
            onPress={() => void run(fetchUpdate)}
          />
        </ActionRow>
        <ActionButton
          disabled={busy || !enabled || !status.isUpdatePending}
          tone="danger"
          label="重载并应用"
          onPress={confirmReload}
        />
      </Panel>
      <Panel eyebrow="本机日志">
        <ActionRow>
          <ActionButton
            disabled={busy}
            tone="secondary"
            label="读取最近 1 小时"
            onPress={() => void run(readLogs)}
          />
          <ActionButton disabled={busy} tone="danger" label="清空日志" onPress={confirmClear} />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          manual
          ready={state.phase === 'success'}
          expected="下载后当前版本保持不变。重载后 ID 与下载版本一致，回滚后来源应为内嵌。无可用版本或仅查询日志时，不能判定整个更新流程通过。"
        />
      </Panel>
    </>
  );
}
