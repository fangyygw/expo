import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 临时值往返',
    data: [
      { id: 'F-01-001', title: '临时值写入、读取和删除', desc: '写入固定中文样本，核对同步回读和删除后的空值。' },
    ],
  },
  {
    id: 'F-11',
    title: 'F-11 生物认证',
    data: [
      { id: 'F-11-001', title: '生物认证保护', desc: '用系统认证写入并读取临时值，再验证取消行为。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 公开方法',
    data: [
      { id: 'F-12-001', title: 'isAvailableAsync', desc: '检查原生存储是否可用。' },
      { id: 'F-12-002', title: 'setItemAsync', desc: '异步写入并读回中文样本。' },
      { id: 'F-12-003', title: 'getItemAsync', desc: '读取有值和未写入的临时键。' },
      { id: 'F-12-004', title: 'deleteItemAsync', desc: '删除临时键后检查空结果。' },
      { id: 'F-12-005', title: 'setItem', desc: '同步写入并异步读回同一测试键。' },
      { id: 'F-12-006', title: 'getItem', desc: '同步读取空键与已写入的键。' },
      { id: 'F-12-007', title: 'canUseBiometricAuthentication', desc: '读取设备的生物认证能力。' },
    ],
  },
];

export const methodCases: Record<string, string> = {
  isAvailableAsync: 'F-12-001',
  setItemAsync: 'F-12-002',
  getItemAsync: 'F-12-003',
  deleteItemAsync: 'F-12-004',
  setItem: 'F-12-005',
  getItem: 'F-12-006',
  canUseBiometricAuthentication: 'F-12-007',
};
