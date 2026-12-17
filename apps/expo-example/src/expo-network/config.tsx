import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 网络连接状态',
    data: [
      { id: 'F-01-001', title: '读取当前网络状态', desc: '网络类型属于枚举，联网字段是可选布尔值。鸿蒙没有默认网络时为 NONE，两个联网字段均为 false。' },
      { id: 'F-01-002', title: '查询 IPv4 地址', desc: '结果是 IPv4 点分十进制形式，四段均在 0 至 255。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 系统开关与订阅',
    data: [
      { id: 'F-02-001', title: '读取飞行模式', desc: '返回布尔值，与系统面板中的当前开关相符。' },
      { id: 'F-02-002', title: '等待网络切换事件', desc: '对照订阅收到有效的网络变更。' },
      { id: 'F-02-003', title: '验证网络退订', desc: '对照订阅收到有效的网络变更。 已退订订阅回调数为 0。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 网络状态 Hook',
    data: [
      { id: 'F-12-001', title: '核对实时网络 Hook', desc: 'Hook 的 type、isConnected、isInternetReachable 与主动查询一致。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'getNetworkStateAsync': 'F-01-001',
  'getIpAddressAsync': 'F-01-002',
  'isAirplaneModeEnabledAsync': 'F-02-001',
  'addNetworkStateListener': 'F-02-002',
  'EventSubscription#remove': 'F-02-003',
  'useNetworkState': 'F-12-001',
};
