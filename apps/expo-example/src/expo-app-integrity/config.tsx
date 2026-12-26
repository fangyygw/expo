import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  isSupported: 'F-01-001',
  isHardwareAttestationSupportedAsync: 'F-01-001',
  checkSystemIntegrityAsync: 'F-01-002',
  generateKeyAsync: 'F-02-001',
  attestKeyAsync: 'F-02-001',
  generateAssertionAsync: 'F-02-001',
  prepareIntegrityTokenProviderAsync: 'F-02-002',
  requestIntegrityCheckAsync: 'F-02-002',
  generateHardwareAttestedKeyAsync: 'F-02-002',
  getAttestationCertificateChainAsync: 'F-02-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 完整性能力查询与系统检测',
    data: [
      {
        id: 'F-01-001',
        title: '查询完整性服务支持状态',
        desc: '核对 isSupported 与 isHardwareAttestationSupportedAsync 的布尔语义。',
      },
      {
        id: 'F-01-002',
        title: '执行系统完整性检测',
        desc: '在支持的 HarmonyOS 上调用 checkSystemIntegrityAsync，未开通服务时说明配置前提。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 平台专属证明能力',
    data: [
      {
        id: 'F-02-001',
        title: 'iOS App Attest 密钥与断言',
        desc: '在支持的 iOS 设备上生成 App Attest 密钥；其他平台显示条件不满足。',
      },
      {
        id: 'F-02-002',
        title: 'Android Play Integrity 与硬件证明',
        desc: '在 Android 上查询硬件证明能力并生成测试证明键；其他平台显示条件不满足。',
      },
    ],
  },
];
