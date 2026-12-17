import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 设备信息与能力',
    data: [
      { id: 'F-01-001', title: '读取设备类型', desc: '异步结果是 DeviceType 枚举成员。鸿蒙同步与异步结果相同。' },
      { id: 'F-01-002', title: '读取应用内存上限', desc: '返回正的安全整数，或用 MAX_SAFE_INTEGER 表示无限制。鸿蒙 totalMemory 为正且按字节表示。' },
      { id: 'F-01-003', title: '列出系统功能', desc: 'Android 功能列表非空且每项是非空字符串，iOS 和 Web 返回空数组。' },
      { id: 'F-01-004', title: '查询实验性 Root 状态', desc: '返回布尔值；Web 返回 false。' },
      { id: 'F-01-005', title: '读取外部应用安装权限', desc: '返回布尔值，并与系统对当前应用的授权开关一致。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 系统字段',
    data: [
      { id: 'F-02-001', title: '核对系统和设备字段', desc: 'API 等级为空或为正整数；鸿蒙 API 等级为正且系统名称为 HarmonyOS。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 运行时间与系统能力',
    data: [
      { id: 'F-12-001', title: '检查启动时长', desc: '两次时长均为非负的毫秒数，保持前台时第二次读数应比第一次增长。' },
      { id: 'F-12-002', title: '核对系统能力', desc: '鸿蒙和 Android 应对已知能力返回 true，对虚构能力返回 false，iOS 和 Web 返回 false。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  getDeviceTypeAsync: 'F-01-001',
  getMaxMemoryAsync: 'F-01-002',
  getPlatformFeaturesAsync: 'F-01-003',
  isRootedExperimentalAsync: 'F-01-004',
  isSideLoadingEnabledAsync: 'F-01-005',
  getUptimeAsync: 'F-12-001',
  hasPlatformFeatureAsync: 'F-12-002',
};
