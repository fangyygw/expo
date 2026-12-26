import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 蜂窝网络和运营商',
    data: [
      { id: 'F-01-001', title: '读取移动网络制式', desc: '返回 CellularGeneration 的成员。无网络或权限不足时允许 UNKNOWN。' },
      { id: 'F-01-002', title: '读取运营商名称', desc: '运营商为非空字符串，无法获取时为 null。' },
      { id: 'F-01-003', title: '读取运营商 ISO 国家代码', desc: '返回两个英文字母或 null。' },
      { id: 'F-01-004', title: '读取移动国家代码', desc: 'MCC 为三位数字或 null。' },
      { id: 'F-01-005', title: '读取移动网络代码', desc: 'MNC 为两位或三位数字，无法获取时为 null。' },
      { id: 'F-01-006', title: '查询兼容 VoIP 能力', desc: '返回布尔值，能力不可用时允许 null。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 电话状态权限',
    data: [
      { id: 'F-02-001', title: '读取电话状态权限', desc: 'status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。' },
      { id: 'F-02-002', title: '请求电话状态权限', desc: 'status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。' },
      { id: 'F-02-003', title: '刷新电话状态权限 Hook', desc: 'status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'CellularGeneration': 'F-01-001',
  'getCellularGenerationAsync': 'F-01-001',
  'getCarrierNameAsync': 'F-01-002',
  'getIsoCountryCodeAsync': 'F-01-003',
  'getMobileCountryCodeAsync': 'F-01-004',
  'getMobileNetworkCodeAsync': 'F-01-005',
  'allowsVoipAsync': 'F-01-006',
  'getPermissionsAsync': 'F-02-001',
  'requestPermissionsAsync': 'F-02-002',
  'usePermissions': 'F-02-003',
};
