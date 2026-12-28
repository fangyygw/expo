import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 启动常量、状态机上下文与本地日志',
    data: [
      {
        id: 'F-01-001',
        title: '读取启动常量、枚举与 latestContext / useUpdates 状态',
        desc: '校验 isEnabled、isEmbeddedLaunch、runtimeVersion、5 个枚举、latestContext 与 useUpdates。',
      },
      {
        id: 'F-01-002',
        title: '读取本地更新日志 readLogEntriesAsync',
        desc: '校验日志条目时间戳与级别结构，不清空日志。',
      },
      {
        id: 'F-01-003',
        title: '清理本地更新日志 clearLogEntriesAsync',
        desc: '执行 clearLogEntriesAsync 并回读确认返回合法日志数组。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 请求附加参数与运行时覆盖契约',
    data: [
      {
        id: 'F-02-001',
        title: '读写更新附加参数 setExtraParamAsync / getExtraParamsAsync',
        desc: '验证临时参数读写与清理；未启用更新控制器时核对禁用态提示。',
      },
      {
        id: 'F-02-002',
        title: '请求头与更新地址覆盖安全护栏',
        desc: '验证未开启防变砖选项或禁用态下拒绝非授权 URL/请求头覆盖。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 远程检查、下载与重载生命周期',
    data: [
      {
        id: 'F-03-001',
        title: '检查、下载、回滚与重载生命周期',
        desc: '检查签名更新、日志、待切换版本和回滚状态（需独立发布包）。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isEnabled: 'F-01-001',
  isEmbeddedLaunch: 'F-01-001',
  isEmergencyLaunch: 'F-01-001',
  emergencyLaunchReason: 'F-01-001',
  launchDuration: 'F-01-001',
  runtimeVersion: 'F-01-001',
  channel: 'F-01-001',
  checkAutomatically: 'F-01-001',
  updateId: 'F-01-001',
  createdAt: 'F-01-001',
  manifest: 'F-01-001',
  latestContext: 'F-01-001',
  useUpdates: 'F-01-001',
  UpdateCheckResultNotAvailableReason: 'F-01-001',
  UpdateInfoType: 'F-01-001',
  UpdatesCheckAutomaticallyValue: 'F-01-001',
  UpdatesLogEntryCode: 'F-01-001',
  UpdatesLogEntryLevel: 'F-01-001',
  readLogEntriesAsync: 'F-01-002',
  clearLogEntriesAsync: 'F-01-003',
  getExtraParamsAsync: 'F-02-001',
  setExtraParamAsync: 'F-02-001',
  setUpdateRequestHeadersOverride: 'F-02-002',
  setUpdateURLAndRequestHeadersOverride: 'F-02-002',
  checkForUpdateAsync: 'F-03-001',
  fetchUpdateAsync: 'F-03-001',
  reloadAsync: 'F-03-001',
};
