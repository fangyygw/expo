import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  isEligibleForAgeFeaturesAsync: 'F-01-001',
  requestAgeRangeAsync: 'F-01-002',
  getRequiredRegulatoryFeaturesAsync: 'F-02-001',
  showSignificantUpdateAcknowledgmentAsync: 'F-02-001',
  requestAgeSignalsAccessAsync: 'F-02-002',
  setFakeAgeSignals: 'F-02-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 年龄特性与年龄区间查询',
    data: [
      {
        id: 'F-01-001',
        title: '查询年龄特性适用性',
        desc: '调用 isEligibleForAgeFeaturesAsync()，核对返回 boolean 或 null。',
      },
      {
        id: 'F-01-002',
        title: '请求用户年龄区间',
        desc: '调用 requestAgeRangeAsync({ threshold1: 13, threshold2: 16, threshold3: 18 }) 核对结构。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 平台专属监管与模拟信号',
    data: [
      {
        id: 'F-02-001',
        title: 'iOS 监管义务与更新确认',
        desc: '在 iOS 26.4+ 查询监管特征与更新确认；其他平台显示条件不满足。',
      },
      {
        id: 'F-02-002',
        title: 'Android Age Signals 模拟与授权',
        desc: '在 Android Debug 包中设置模拟信号并请求状态；其他平台显示条件不满足。',
      },
    ],
  },
];
