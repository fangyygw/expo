import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 设备信息与能力',
    data: [
      { id: 'F-01-001', title: '读取设备类型', desc: '校验 DeviceType 枚举；原生平台同步 deviceType 与异步 getDeviceTypeAsync() 一致。' },
      { id: 'F-01-002', title: '读取应用内存上限', desc: 'Android 与 HarmonyOS 校验内存上限及 totalMemory 为正安全整数；iOS/Web 验证抛 ERR_UNAVAILABLE。' },
      { id: 'F-01-003', title: '列出系统功能', desc: 'Android 返回非空系统功能清单；其他平台验证返回空数组 [] 后显示条件不满足。' },
      { id: 'F-01-004', title: '查询实验性 Root 状态', desc: 'Android/iOS 返回布尔值（Web 为 false）；HarmonyOS API 18+ 且已开通 AGC Device Security 时返回布尔值，否则（ERR_UNAVAILABLE）显示条件不满足。' },
      { id: 'F-01-005', title: '读取外部应用安装权限', desc: 'Android 特有 API，支持平台返回布尔值；其他平台验证抛 ERR_UNAVAILABLE 后显示条件不满足。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 系统字段',
    data: [
      { id: 'F-02-001', title: '核对系统和设备字段', desc: '覆盖全部 18 个公开设备与系统常量，按 iOS/Android/HarmonyOS/Web 对称校验类型与取值。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 运行时长与系统能力',
    data: [
      { id: 'F-03-001', title: '检查启动时长', desc: '两次时长均为非负的毫秒数，保持前台间隔 300 ms 后第二次读数严格增长。' },
      { id: 'F-03-002', title: '核对系统能力', desc: 'Android 与 HarmonyOS 对已知能力返回 true、虚构/跨平台/空串返回 false；iOS/Web 返回 false。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  DeviceType: 'F-01-001',
  isDevice: 'F-02-001',
  brand: 'F-02-001',
  manufacturer: 'F-02-001',
  modelId: 'F-02-001',
  modelName: 'F-02-001',
  designName: 'F-02-001',
  productName: 'F-02-001',
  deviceType: 'F-02-001',
  deviceYearClass: 'F-02-001',
  totalMemory: 'F-02-001',
  supportedCpuArchitectures: 'F-02-001',
  osName: 'F-02-001',
  osVersion: 'F-02-001',
  osBuildId: 'F-02-001',
  osInternalBuildId: 'F-02-001',
  osBuildFingerprint: 'F-02-001',
  platformApiLevel: 'F-02-001',
  deviceName: 'F-02-001',
  getDeviceTypeAsync: 'F-01-001',
  getMaxMemoryAsync: 'F-01-002',
  getPlatformFeaturesAsync: 'F-01-003',
  isRootedExperimentalAsync: 'F-01-004',
  isSideLoadingEnabledAsync: 'F-01-005',
  getUptimeAsync: 'F-03-001',
  hasPlatformFeatureAsync: 'F-03-002',
};
