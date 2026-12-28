import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 宿主与商店信息',
    data: [
      { id: 'F-01-001', title: '核对应用标识和版本', desc: 'iOS/Android/HarmonyOS 核对应用标识、版本、构建号与工程配置一致，应用名称非空。' },
      { id: 'F-01-002', title: '读取商店安装来源', desc: 'Android 特有 API，支持平台返回字符串；其他平台验证抛 ERR_UNAVAILABLE 后显示条件不满足。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 平台专属信息',
    data: [
      { id: 'F-02-001', title: '核对 Android 安装标识', desc: 'Android 特有 API，支持平台返回稳定十六进制字符串；其他平台显示条件不满足。' },
      { id: 'F-02-002', title: '核对 iOS 厂商标识', desc: 'iOS 特有 API，支持平台返回 UUID 格式厂商标识；其他平台显示条件不满足。' },
      { id: 'F-02-003', title: '读取 APNs 环境', desc: 'iOS 特有 API，支持平台返回 development、production 或 null；其他平台显示条件不满足。' },
      { id: 'F-02-004', title: '读取 iOS 发布类型', desc: 'iOS 特有 API，校验 ApplicationReleaseType 全部 6 个枚举值；其他平台显示条件不满足。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 安装与更新时间',
    data: [
      { id: 'F-03-001', title: '读取首次安装时间', desc: '返回有效 Date，时间大于 Unix 纪元且不晚于当前时间。' },
      { id: 'F-03-002', title: '核对应用更新时间', desc: 'Android 与 HarmonyOS 核对首次安装不晚于最后更新且不晚于当前时间；iOS/Web 显示条件不满足。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'ApplicationReleaseType': 'F-02-004',
  'applicationId': 'F-01-001',
  'applicationName': 'F-01-001',
  'nativeApplicationVersion': 'F-01-001',
  'nativeBuildVersion': 'F-01-001',
  'getInstallReferrerAsync': 'F-01-002',
  'getAndroidId': 'F-02-001',
  'getIosIdForVendorAsync': 'F-02-002',
  'getIosPushNotificationServiceEnvironmentAsync': 'F-02-003',
  'getIosApplicationReleaseTypeAsync': 'F-02-004',
  'getInstallationTimeAsync': 'F-03-001',
  'getLastUpdateTimeAsync': 'F-03-002',
};
