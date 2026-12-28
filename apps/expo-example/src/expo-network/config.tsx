import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 网络连接状态',
    data: [
      { id: 'F-01-001', title: '读取当前网络状态', desc: '核对 NetworkStateType 枚举、type、isConnected 与 isInternetReachable 字段一致性。' },
      { id: 'F-01-002', title: '查询 IPv4 地址', desc: '验证 getIpAddressAsync 返回合法点分十进制 IPv4（无网络时为 0.0.0.0）。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 平台特有与订阅',
    data: [
      { id: 'F-02-001', title: '读取飞行模式', desc: '核对 isAirplaneModeEnabledAsync（@platform android）在 Android 执行真实断言，在非 Android 平台进入条件不满足。' },
      { id: 'F-02-002', title: '等待网络切换事件', desc: '验证 addNetworkStateListener 在切换网络时收到有效事件并在结束后清理。' },
      { id: 'F-02-003', title: '验证网络退订', desc: '验证 EventSubscription.remove() 退订后不再收到事件，对照订阅仍正常触发。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 网络状态 Hook',
    data: [
      { id: 'F-03-001', title: '核对实时网络 Hook', desc: '实时展示 useNetworkState 状态并核对与 getNetworkStateAsync 一致。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'getNetworkStateAsync': 'F-01-001',
  'NetworkStateType': 'F-01-001',
  'getIpAddressAsync': 'F-01-002',
  'isAirplaneModeEnabledAsync': 'F-02-001',
  'addNetworkStateListener': 'F-02-002',
  'EventSubscription#remove': 'F-02-003',
  'useNetworkState': 'F-03-001',
};
