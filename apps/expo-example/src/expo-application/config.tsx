import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 宿主与商店信息',
    data: [
      { id: 'F-01-001', title: '核对应用标识和版本', desc: '应用标识、版本、构建号分别与工程配置一致，应用名称为非空字符串。' },
      { id: 'F-01-002', title: '读取商店安装来源', desc: '返回字符串。缺少 Play 服务时显示条件不满足。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 平台专属信息',
    data: [
      { id: 'F-02-001', title: '核对 Android 安装标识', desc: '返回非空十六进制字符串，同一次执行两次读取相同。' },
      { id: 'F-02-002', title: '核对 iOS 厂商标识', desc: '非空值符合 UUID 格式；返回 null 时提示重试条件。' },
      { id: 'F-02-003', title: '读取 APNs 环境', desc: '返回 development、production 或模拟器的 null。' },
      { id: 'F-02-004', title: '读取 iOS 发布类型', desc: '返回 ApplicationReleaseType 枚举内的值。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 安装和更新时间',
    data: [
      { id: 'F-12-001', title: '读取首次安装时间', desc: '返回有效 Date，时间大于 Unix 纪元且不晚于当前时间。' },
      { id: 'F-12-002', title: '核对应用更新时间', desc: '两个值均为有效 Date，首次安装不晚于最后更新，最后更新不晚于当前时间。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'getInstallReferrerAsync': 'F-01-002',
  'getAndroidId': 'F-02-001',
  'getIosIdForVendorAsync': 'F-02-002',
  'getIosPushNotificationServiceEnvironmentAsync': 'F-02-003',
  'getIosApplicationReleaseTypeAsync': 'F-02-004',
  'getInstallationTimeAsync': 'F-12-001',
  'getLastUpdateTimeAsync': 'F-12-002',
};
